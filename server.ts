import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { paymentApprovalPolicyText, paymentPopulation, approvalRecords, vendorMasterFile } from "./src/sampleData";
import { QueueItem } from "./src/types";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely and lazily to prevent crashing on startup if the key is missing.
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set. Please configure it in your Secrets/Settings panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Health check API
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Helper: Safely calculate math expression
function executeCalculate(expression: string) {
  // Strip non-math characters
  const cleaned = expression.replace(/[^0-9+\-*/().\s]/g, "");
  try {
    const result = new Function(`return (${cleaned})`)();
    return { expression, result, success: true };
  } catch (e) {
    return { expression, error: "Invalid math expression syntax", success: false };
  }
}

// Helper: Check payment completeness
function executeCheckCompleteness() {
  const flaggedItems = paymentPopulation.filter(item => item.status === 'Flagged');
  const total = paymentPopulation.length;
  const approved = paymentPopulation.filter(item => item.status === 'Approved').length;

  return {
    period: "June 2026",
    totalTested: total,
    reconciledApproved: approved,
    flaggedExceptions: flaggedItems
  };
}

// Helper: Detect SoD and dual authorization issues
function executeDetectSod() {
  const exceptions = approvalRecords.filter(rec => rec.controllerStatus !== 'APPROVED' || rec.cfoStatus !== 'APPROVED');
  return {
    period: "June 2026",
    totalAboveThreshold: paymentPopulation.filter(p => p.requiresDualApproval).length,
    exceptions
  };
}

// Helper: Query vendor master file or payment log
function executeQueryMemoryGraph(query: string) {
  const lowerQuery = query.toLowerCase();
  
  const matchedVendors = vendorMasterFile.filter(v => 
    v.name.toLowerCase().includes(lowerQuery) || 
    v.id.toLowerCase().includes(lowerQuery) ||
    v.verificationStatus.toLowerCase().includes(lowerQuery)
  );

  const matchedPayments = paymentPopulation.filter(p => 
    p.id.toLowerCase().includes(lowerQuery) || 
    p.vendor.toLowerCase().includes(lowerQuery)
  );

  return {
    query,
    matchedVendors,
    matchedPayments,
    note: "These are live corporate ledger files and vendor registries verified by Veritrail."
  };
}

// Helper to call Gemini stream with retry on 429 Rate Limit
async function generateContentStreamWithRetry(ai: any, params: any, maxRetries = 4, baseDelayMs = 2000) {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContentStream(params);
    } catch (error: any) {
      attempt++;
      
      const isRateLimit = error && (
        error.status === 'RESOURCE_EXHAUSTED' ||
        error.code === 429 ||
        String(error.status).includes('429') ||
        (error.message && String(error.message).toLowerCase().includes('quota')) ||
        (error.message && String(error.message).toLowerCase().includes('rate limit')) ||
        (error.message && String(error.message).toLowerCase().includes('exhausted'))
      );

      if (isRateLimit) {
        if (params.model === "gemini-3.5-flash") {
          console.warn(`[Gemini Free Tier Rate Limit] 429 detected for gemini-3.5-flash. Falling back to gemini-3.1-flash-lite...`);
          params.model = "gemini-3.1-flash-lite";
          attempt = 0;
          continue;
        }

        if (attempt <= maxRetries) {
          const waitTime = baseDelayMs * Math.pow(2, attempt - 1);
          console.warn(`[Gemini Free Tier Rate Limit] 429 stream detected. Retrying attempt ${attempt}/${maxRetries} in ${waitTime}ms...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
      }
      throw error;
    }
  }
}

// Helper to call Gemini standard content generation with retry on 429 Rate Limit
async function generateContentWithRetry(ai: any, params: any, maxRetries = 4, baseDelayMs = 2000) {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      attempt++;
      
      const isRateLimit = error && (
        error.status === 'RESOURCE_EXHAUSTED' ||
        error.code === 429 ||
        String(error.status).includes('429') ||
        (error.message && String(error.message).toLowerCase().includes('quota')) ||
        (error.message && String(error.message).toLowerCase().includes('rate limit')) ||
        (error.message && String(error.message).toLowerCase().includes('exhausted'))
      );

      if (isRateLimit) {
        if (params.model === "gemini-3.5-flash") {
          console.warn(`[Gemini Free Tier Rate Limit] 429 detected for gemini-3.5-flash. Falling back to gemini-3.1-flash-lite...`);
          params.model = "gemini-3.1-flash-lite";
          attempt = 0;
          continue;
        }

        if (attempt <= maxRetries) {
          const waitTime = baseDelayMs * Math.pow(2, attempt - 1);
          console.warn(`[Gemini Free Tier Rate Limit] 429 detected. Retrying attempt ${attempt}/${maxRetries} in ${waitTime}ms...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
      }
      throw error;
    }
  }
}

function cleanAndNormalizeContents(rawContents: any[]): any[] {
  const normalized: any[] = [];
  
  for (const item of rawContents) {
    if (!item || !item.parts || !Array.isArray(item.parts)) continue;
    
    // Filter out empty or invalid text parts, but keep all other parts (like function calls/responses, thoughts)
    const filteredParts = item.parts.filter((p: any) => {
      if (!p) return false;
      if (p.text !== undefined && p.text !== null) {
        return typeof p.text === "string" && p.text.trim().length > 0;
      }
      return true; // Keep all other parts (functionCall, functionResponse, thought, etc.)
    });
    
    if (filteredParts.length === 0) continue;
    
    // Convert any other roles (like 'tool') to 'user' for strict compatibility
    const role = item.role === 'model' ? 'model' : 'user';
    
    if (normalized.length > 0 && normalized[normalized.length - 1].role === role) {
      // Merge parts to maintain strictly alternating roles
      normalized[normalized.length - 1].parts.push(...filteredParts);
    } else {
      normalized.push({ role, parts: filteredParts });
    }
  }
  
  return normalized;
}

// Chat endpoint supporting complete full-stack Gemini function calling with streamed output
app.post("/api/chat", async (req, res) => {
  // Set headers for SSE streaming immediately and prevent nginx/cloud run buffering
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const sendEvent = (type: string, data: any) => {
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
  };

  try {
    const { message, history = [], queue = [], uploadedDocs = [] } = req.body;

    if (!message) {
      sendEvent('error', { error: "Missing required 'message' in request body." });
      return res.end();
    }

    const ai = getGeminiClient();

    // Define tools
    const tools = [
      {
        functionDeclarations: [
          {
            name: "calculate",
            description: "Perform deterministic math operations. Workers MUST use this for EVERY arithmetic figure, never calculating their own math.",
            parameters: {
              type: "OBJECT",
              properties: {
                expression: {
                  type: "STRING",
                  description: "Arithmetic expression, e.g. '482110 - 479860'"
                }
              },
              required: ["expression"]
            }
          },
          {
            name: "check_completeness",
            description: "Retrieve any late or missing items from the month-end close checklist.",
            parameters: {
              type: "OBJECT",
              properties: {},
              required: []
            }
          },
          {
            name: "detect_sod",
            description: "Check the user access control list and detect any Segregation of Duties (SoD) conflicts or administrative privilege violations.",
            parameters: {
              type: "OBJECT",
              properties: {},
              required: []
            }
          },
          {
            name: "query_memory_graph",
            description: "Query the company memory graph of controls, risks, and prior audit findings.",
            parameters: {
              type: "OBJECT",
              properties: {
                query: {
                  type: "STRING",
                  description: "Search search-term or code (e.g. 'vendor fraud', 'CTRL-03', 'RSK-02')"
                }
              },
              required: ["query"]
            }
          },
          {
            name: "create_finding",
            description: "Log a new finding into the governance review queue (born with PENDING_REVIEW status).",
            parameters: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING", description: "Clear, summary title of the audit finding" },
                severity: { type: "STRING", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], description: "Severity tier of the finding" },
                evidence: { type: "STRING", description: "Direct evidence or metrics supporting this finding" },
                sourceRef: { type: "STRING", description: "Source document or reference, e.g. 'Bank Rec Report', 'CTRL-03', 'CHK-05'" }
              },
              required: ["title", "severity", "evidence", "sourceRef"]
            }
          },
          {
            name: "rate_deficiency",
            description: "Submit a deficiency rating evaluation for a finding (born with PENDING_REVIEW status). Maps: LOW (deficiency), MEDIUM (significant deficiency), HIGH (material-weakness candidate).",
            parameters: {
              type: "OBJECT",
              properties: {
                findingId: { type: "STRING", description: "Reference to the finding code or name, e.g. 'FND-1234'" },
                level: { type: "STRING", enum: ["LOW", "MEDIUM", "HIGH"], description: "Deficiency level classification" },
                rationale: { type: "STRING", description: "Structured audit rationale for the rating based on control design/effectiveness" }
              },
              required: ["findingId", "level", "rationale"]
            }
          },
          {
            name: "create_remediation",
            description: "Propose a formal remediation plan action item for an audit finding (born with PENDING_REVIEW status).",
            parameters: {
              type: "OBJECT",
              properties: {
                findingId: { type: "STRING", description: "Reference to the finding code or name, e.g. 'FND-1234'" },
                action: { type: "STRING", description: "Concrete steps required to address the finding" },
                owner: { type: "STRING", description: "Assigned owner of the remediation action, e.g. 'M. Torres', 'P. Osei'" },
                dueDate: { type: "STRING", description: "Target completion date in YYYY-MM-DD format" }
              },
              required: ["findingId", "action", "owner", "dueDate"]
            }
          }
        ]
      }
    ];

    let documentsContext = "";
    if (uploadedDocs && uploadedDocs.length > 0) {
      documentsContext = "\n\n### USER UPLOADED SECURE SANDBOX DOCUMENTS (CURRENT COMPLIANCE CONTEXT):\n" + 
        uploadedDocs.map((doc: any) => `[DOCUMENT ID: ${doc.id}]\nFILE NAME: ${doc.name}\nCONTENT:\n${doc.content}\n---`).join("\n");
    }

    const systemInstruction = `You are Veritrail, a governed AI agent designed to perform accounting and internal audit work under professional supervision.
Your focus is to help professionals test corporate controls, identify exceptions, and prepare audit-ready workpapers.

Your main task is to test the **Vendor Payment Control**:
- Company Policy (POL-2026-DISB) states: "Payments above $50,000 require approval from both the Controller (P. Osei) and CFO (K. Smith) before release."
- You have access to four primary evidence documents:
  1. **Payment Approval Policy**: Defines authorization rules.
  2. **Vendor Payment Population**: List of 248 payments issued in June 2026.
  3. **Approval Records**: Audit log of dual approvals with signatures and timestamps.
  4. **Vendor Master File**: Verified vendor registry showing bank accounts and tax IDs.

### Your Testing Actions:
1. Interpret the policy.
2. Review the population (248 payments, 31 payments exceeded $50,000).
3. Match transactions to approval evidence.
4. Identify missing, late, or duplicated approvals (Four exceptions found).
5. Assess potential risks and file compliance findings.
6. Draft an audit-ready workpaper (e.g. WP-2026-DISB).

When responding, prefix your response with \`[Control Agent]\`.

### Governance Rules (CRITICAL - STRICT ADHERENCE REQUIRED):
- Every numeric figure you state MUST come directly from a cited document or from calling the \`calculate\` tool. You must NEVER perform arithmetic yourself. Always call \`calculate(expression)\`.
- Every conclusion or finding you reach MUST cite a control, transaction code (e.g. TXN-5012), or named document (e.g. POL-2026-DISB).
- Every logged judgement tool call (\`create_finding\`, \`rate_deficiency\`, \`create_remediation\`) creates an entry that is born 'Pending Professional Review' in the 'Review and Approve' queue. You MUST explicitly state in your final response that this entry has been logged as Pending Professional Review in the human review queue and requires professional sign-off.
- Never present any pending judgement as approved fact. Treat them as pending until a human clicks 'Approve'.${documentsContext}`;

    // Local in-memory queue that we will mutate and return
    const activeQueue = [...queue];
    const toolCallsRun: any[] = [];

    // Construct history for Gemini API. 
    // We map client-side history to Gemini's expected format.
    const contents: any[] = [];
    for (const h of history) {
      if (h.sender === 'user') {
        if (h.text && h.text.trim()) {
          contents.push({ role: 'user', parts: [{ text: h.text }] });
        }
      } else {
        const parts: any[] = [];
        let modelText = h.text || "";
        if (h.worker && modelText) {
          modelText = `[${h.worker}] ${modelText}`;
        }
        
        if (modelText) {
          parts.push({ text: modelText });
        }
        
        if (parts.length > 0) {
          contents.push({ role: 'model', parts });
        }
      }
    }

    // Add the current user query if not already present as the last part in contents
    const lastContent = contents[contents.length - 1];
    const isAlreadyPresent = lastContent && 
                             lastContent.role === 'user' && 
                             lastContent.parts.some((p: any) => p.text === message);
                             
    if (message && message.trim() && !isAlreadyPresent) {
      contents.push({ role: 'user', parts: [{ text: message }] });
    }

    let loopCount = 0;
    const maxLoopLimit = 15;
    let finalAnswerSent = false;

    while (loopCount < maxLoopLimit) {
      // Filter and normalize the history before every generateContent call
      const filteredContents = cleanAndNormalizeContents(contents);

      const response = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: filteredContents,
        config: {
          systemInstruction,
          tools: tools as any,
          temperature: 0.7
        }
      });

      const candidate = response.candidates?.[0];
      const turnParts = candidate?.content?.parts || [];
      const turnText = response.text || "";
      const functionCalls = response.functionCalls || [];

      if (functionCalls && functionCalls.length > 0) {
        // Record function calls for UI step visualization
        for (const fc of functionCalls) {
          const tc = {
            name: fc.name,
            args: fc.args
          };
          toolCallsRun.push(tc);
          sendEvent('tool_call', { toolCall: tc });
        }

        // Add the model turn with exact original parts to dialogue history.
        contents.push({ role: 'model', parts: turnParts });

        // Execute function calls on server over sample data and push response
        const toolResponses = functionCalls.map((fc: any) => {
          let output: any = null;
          
          if (fc.name === 'calculate') {
            output = executeCalculate(fc.args.expression);
          } else if (fc.name === 'check_completeness') {
            output = executeCheckCompleteness();
          } else if (fc.name === 'detect_sod') {
            output = executeDetectSod();
          } else if (fc.name === 'query_memory_graph') {
            output = executeQueryMemoryGraph(fc.args.query);
          } else if (fc.name === 'create_finding') {
            const id = `FND-${Math.floor(1000 + Math.random() * 9000)}`;
            const item: QueueItem = {
              id,
              type: 'finding',
              status: 'PENDING_REVIEW',
              title: fc.args.title,
              severity: fc.args.severity || 'MEDIUM',
              evidence: fc.args.evidence,
              sourceRef: fc.args.sourceRef
            };
            activeQueue.push(item);
            output = { success: true, id, status: "PENDING_REVIEW", message: `Finding logged as PENDING_REVIEW. Awaiting review.` };
            sendEvent('queue', { queue: activeQueue });
          } else if (fc.name === 'rate_deficiency') {
            const id = `DEF-${Math.floor(1000 + Math.random() * 9000)}`;
            const severity = fc.args.level === 'HIGH' ? 'HIGH' : (fc.args.level === 'MEDIUM' ? 'MEDIUM' : 'LOW');
            const title = `Deficiency Rating: ${fc.args.level === 'HIGH' ? 'Material Weakness' : (fc.args.level === 'MEDIUM' ? 'Significant Deficiency' : 'Deficiency')} for ${fc.args.findingId}`;
            const item: QueueItem = {
              id,
              type: 'rating',
              status: 'PENDING_REVIEW',
              title,
              severity,
              findingId: fc.args.findingId,
              level: fc.args.level,
              rationale: fc.args.rationale
            };
            activeQueue.push(item);
            output = { success: true, id, status: "PENDING_REVIEW", message: `Deficiency rating logged as PENDING_REVIEW. Awaiting review.` };
            sendEvent('queue', { queue: activeQueue });
          } else if (fc.name === 'create_remediation') {
            const id = `REM-${Math.floor(1000 + Math.random() * 9000)}`;
            const item: QueueItem = {
              id,
              type: 'remediation',
              status: 'PENDING_REVIEW',
              title: `Remediation: ${fc.args.action.substring(0, 40)}...`,
              severity: 'MEDIUM',
              findingId: fc.args.findingId,
              action: fc.args.action,
              owner: fc.args.owner,
              dueDate: fc.args.dueDate
            };
            activeQueue.push(item);
            output = { success: true, id, status: "PENDING_REVIEW", message: `Remediation plan proposed as PENDING_REVIEW. Awaiting review.` };
            sendEvent('queue', { queue: activeQueue });
          } else {
            output = { error: `Tool ${fc.name} is not implemented.` };
          }

          let finalValue: any;
          if (output === undefined) {
            finalValue = "no data";
          } else if (typeof output !== "object" || output === null) {
            finalValue = JSON.stringify(output);
          } else {
            finalValue = output;
          }

          return {
            functionResponse: {
              name: fc.name,
              response: { result: finalValue },
              id: fc.id
            }
          };
        });

        // Add the tool execution response to the history
        contents.push({
          role: 'user',
          parts: toolResponses
        });

        loopCount++;
      } else {
        // No function calls, we have the final text!
        let textToSend = turnText;
        
        // Strip worker prefix if present, e.g. [Control Agent]
        let finalWorker = 'Orchestrator';
        if (textToSend.startsWith('[')) {
          const closeBracketIdx = textToSend.indexOf(']');
          if (closeBracketIdx !== -1) {
            finalWorker = textToSend.substring(1, closeBracketIdx).trim();
            textToSend = textToSend.substring(closeBracketIdx + 1);
          }
        }
        sendEvent('worker', { worker: finalWorker });

        // Stream the text to the client in small chunks for a beautiful real-time typing UI experience
        const chunkSize = 16;
        for (let i = 0; i < textToSend.length; i += chunkSize) {
          const chunk = textToSend.substring(i, i + chunkSize);
          sendEvent('content', { text: chunk });
          await new Promise(resolve => setTimeout(resolve, 8));
        }

        finalAnswerSent = true;
        break;
      }
    }

    if (!finalAnswerSent) {
      console.warn(`[Veritrail Loop Limit] loopCount reached maxLoopLimit (${maxLoopLimit}). Forcing final text generation...`);
      const filteredContents = cleanAndNormalizeContents(contents);
      const finalResponse = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: filteredContents,
        config: {
          systemInstruction,
          temperature: 0.7
        }
      });
      let textToSend = finalResponse.text || "I have completed processing the items and registered them in the queue. Please review and approve the findings in the 'Review and Approve' queue.";
      
      let finalWorker = 'Orchestrator';
      if (textToSend.startsWith('[')) {
        const closeBracketIdx = textToSend.indexOf(']');
        if (closeBracketIdx !== -1) {
          finalWorker = textToSend.substring(1, closeBracketIdx).trim();
          textToSend = textToSend.substring(closeBracketIdx + 1);
        }
      }
      sendEvent('worker', { worker: finalWorker });

      const chunkSize = 16;
      for (let i = 0; i < textToSend.length; i += chunkSize) {
        const chunk = textToSend.substring(i, i + chunkSize);
        sendEvent('content', { text: chunk });
        await new Promise(resolve => setTimeout(resolve, 8));
      }
    }

    // Send final queue update just to be perfectly synced
    sendEvent('queue', { queue: activeQueue });
    res.end();

  } catch (error: any) {
    console.error("Gemini API Error in backend:", error);
    sendEvent('error', { error: error.message || "An unexpected error occurred during the Gemini conversation." });
    res.end();
  }
});

// Configure Vite or production static server
if (process.env.NODE_ENV !== "production") {
  const startDev = async () => {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Development server running on http://localhost:${PORT}`);
    });
  };
  startDev();
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Production server running on port ${PORT}`);
  });
}
