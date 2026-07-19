import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  CheckCircle2, 
  AlertTriangle, 
  Activity, 
  FileText, 
  Database, 
  Users, 
  ShieldAlert, 
  Send, 
  RefreshCw, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp, 
  Info, 
  Scale, 
  Lock, 
  Terminal,
  HelpCircle,
  FileCheck2,
  Plus,
  PlusCircle,
  UploadCloud
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Message, QueueItem } from './types';
import { paymentApprovalPolicyText, paymentPopulation, approvalRecords, vendorMasterFile } from './sampleData';

const renderMarkdown = (text: string) => {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="text-sm font-bold text-slate-100 mt-3 mb-1.5 border-b border-slate-800 pb-1">{children}</h1>,
        h2: ({ children }) => <h2 className="text-[13px] font-bold text-slate-100 mt-2.5 mb-1.5 border-b border-slate-800/50 pb-0.5">{children}</h2>,
        h3: ({ children }) => <h3 className="text-xs font-bold text-slate-200 mt-2 mb-1 uppercase tracking-wider text-indigo-400">{children}</h3>,
        p: ({ children }) => <p className="text-xs text-slate-300 leading-relaxed mb-2 last:mb-0">{children}</p>,
        ul: ({ children }) => <ul className="list-disc pl-4 space-y-1 mb-2.5 text-slate-300">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal pl-4 space-y-1 mb-2.5 text-slate-300">{children}</ol>,
        li: ({ children }) => <li className="text-xs leading-relaxed">{children}</li>,
        strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
        code: ({ children }) => <code className="font-mono text-[10px] bg-slate-900 px-1 py-0.5 rounded text-indigo-300 border border-indigo-950">{children}</code>,
        pre: ({ children }) => <pre className="font-mono text-[10px] bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 overflow-x-auto my-2 text-slate-300 scrollbar-thin">{children}</pre>,
        table: ({ children }) => (
          <div className="overflow-x-auto my-3 rounded-lg border border-slate-800/80 bg-slate-950/40 shadow-inner">
            <table className="min-w-full divide-y divide-slate-800 text-left text-[11px]">{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead className="bg-slate-900/60 font-semibold text-slate-200 uppercase tracking-wider text-[9px] font-mono">{children}</thead>,
        tbody: ({ children }) => <tbody className="divide-y divide-slate-900 text-slate-300">{children}</tbody>,
        tr: ({ children }) => <tr className="hover:bg-slate-900/20 transition-colors">{children}</tr>,
        th: ({ children }) => <th className="px-3 py-2 border-b border-slate-800 font-bold">{children}</th>,
        td: ({ children }) => <td className="px-3 py-1.5 font-medium whitespace-nowrap">{children}</td>,
        blockquote: ({ children }) => <blockquote className="border-l-2 border-indigo-500 pl-3 py-0.5 my-2 text-slate-400 italic bg-slate-950/25 rounded-r">{children}</blockquote>,
      }}
    >
      {text}
    </Markdown>
  );
};

export default function App() {
  // Veritrail Control Testing State
  const [hasRunControlTest, setHasRunControlTest] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('veritrail_has_run_control_test');
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const [isTesting, setIsTesting] = useState(false);
  const [testSteps, setTestSteps] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('veritrail_test_steps');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Chat state
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem('veritrail_messages');
      return saved ? JSON.parse(saved) : [
        {
          id: 'welcome',
          sender: 'agent',
          worker: 'Control Agent',
          text: "Welcome to **Veritrail**.\n\nOur AI agents perform accounting and internal audit work under professional supervision.\n\n**Human Approval Required**: No finding is finalized until approved by a reviewer.\n\nUpload a policy, transaction population and supporting evidence. The agent will test the control, identify exceptions and prepare an audit-ready workpaper for your approval.\n\nClick **Run Vendor Payment Control Test** to begin."
        }
      ];
    } catch {
      return [
        {
          id: 'welcome',
          sender: 'agent',
          worker: 'Control Agent',
          text: "Welcome to **Veritrail**.\n\nOur AI agents perform accounting and internal audit work under professional supervision.\n\n**Human Approval Required**: No finding is finalized until approved by a reviewer.\n\nUpload a policy, transaction population and supporting evidence. The agent will test the control, identify exceptions and prepare an audit-ready workpaper for your approval.\n\nClick **Run Vendor Payment Control Test** to begin."
        }
      ];
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review Queue state (starts empty, populated dynamically by agent or scenarios)
  const [reviewQueue, setReviewQueue] = useState<QueueItem[]>(() => {
    try {
      const saved = localStorage.getItem('veritrail_review_queue');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Tab State for left document viewer (Policy, Transactions, Approvals, Vendors, Upload)
  const [activeTab, setActiveTab] = useState<'checklist' | 'bankrec' | 'access' | 'memory' | 'upload'>('checklist');

  // Unlocked tabs state (all start unlocked by default so evidence is fully transparent!)
  const [unlockedTabs, setUnlockedTabs] = useState<Record<'checklist' | 'bankrec' | 'access' | 'memory' | 'upload', boolean>>(() => {
    try {
      const saved = localStorage.getItem('veritrail_unlocked_tabs');
      return saved ? JSON.parse(saved) : {
        checklist: true,
        bankrec: true,
        access: true,
        memory: true,
        upload: true
      };
    } catch {
      return {
        checklist: true,
        bankrec: true,
        access: true,
        memory: true,
        upload: true
      };
    }
  });

  // State to hold user-uploaded test documents
  const [uploadedDocs, setUploadedDocs] = useState<Array<{ 
    id: string; 
    name: string; 
    content: string; 
    date: string; 
    size: number;
    isPdf?: boolean;
    chunks?: number;
  }>>(() => {
    try {
      const saved = localStorage.getItem('veritrail_uploaded_docs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Vectorization & Processing States
  const [isVectorizing, setIsVectorizing] = useState(false);
  const [vectorizingProgress, setVectorizingProgress] = useState(0);
  const [vectorizingStep, setVectorizingStep] = useState('');

  // Interactive logs expanded list
  const [expandedLogs, setExpandedLogs] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Sync state variables to localStorage when they change
  useEffect(() => {
    try {
      localStorage.setItem('veritrail_has_run_control_test', JSON.stringify(hasRunControlTest));
    } catch (e) { console.error(e); }
  }, [hasRunControlTest]);

  useEffect(() => {
    try {
      localStorage.setItem('veritrail_test_steps', JSON.stringify(testSteps));
    } catch (e) { console.error(e); }
  }, [testSteps]);

  useEffect(() => {
    try {
      localStorage.setItem('veritrail_messages', JSON.stringify(messages));
    } catch (e) { console.error(e); }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem('veritrail_review_queue', JSON.stringify(reviewQueue));
    } catch (e) { console.error(e); }
  }, [reviewQueue]);

  useEffect(() => {
    try {
      localStorage.setItem('veritrail_unlocked_tabs', JSON.stringify(unlockedTabs));
    } catch (e) { console.error(e); }
  }, [unlockedTabs]);

  useEffect(() => {
    try {
      localStorage.setItem('veritrail_uploaded_docs', JSON.stringify(uploadedDocs));
    } catch (e) { console.error(e); }
  }, [uploadedDocs]);

  // Handler for Approve action
  const handleApprove = (id: string) => {
    setReviewQueue(prev => prev.map(item => 
      item.id === id ? { ...item, status: 'APPROVED' as const } : item
    ));

    const approvedItem = reviewQueue.find(item => item.id === id);
    if (approvedItem) {
      let explanationText = '';
      if (approvedItem.type === 'remediation') {
        explanationText = `🎉 **Governance Action Approved**: Remediation plan **${approvedItem.id}** (${approvedItem.title}) has been formally authorized.\n\n**Downstream Impact**:\n- Restores **+12%** to our corporate Control Readiness Score.\n- Resolves the active control gap on the compliance dashboard.\n- Owner **${approvedItem.owner || 'Compliance Lead'}** has been notified to execute the deployment. All systems are now in compliance for this scope.`;
      } else if (approvedItem.type === 'rating') {
        explanationText = `⚖️ **Governance Rating Filed**: Deficiency Rating **${approvedItem.id}** (${approvedItem.title}) has been formally recognized and signed off.\n\n**Downstream Impact**:\n- Applies a formal governance penalty of **${approvedItem.level === 'HIGH' ? '-15%' : (approvedItem.level === 'MEDIUM' ? '-8%' : '-3%')}** to our Control Readiness Score.\n- Filed as a formal record in the corporate risk ledger.`;
      } else if (approvedItem.type === 'finding') {
        explanationText = `🔍 **Governance Finding Logged**: Compliance Gap Finding **${approvedItem.id}** (${approvedItem.title}) has been formally logged.\n\n**Downstream Impact**:\n- Deducts **-5%** from our Control Readiness Score.\n- Placed into the active audit ledger pending remediation planning.`;
      }

      setMessages(prev => [
        ...prev,
        {
          id: `system-approve-${id}-${Date.now()}`,
          sender: 'agent',
          worker: 'Orchestrator',
          text: explanationText
        }
      ]);
    }
  };

  // Handler for Dismiss action
  const handleDismiss = (id: string) => {
    setReviewQueue(prev => prev.map(item => 
      item.id === id ? { ...item, status: 'DISMISSED' as const } : item
    ));

    const dismissedItem = reviewQueue.find(item => item.id === id);
    if (dismissedItem) {
      let explanationText = `🚫 **Governance Action Dismissed**: **${dismissedItem.id}** (${dismissedItem.title}) was rejected/dismissed.\n\n**Downstream Impact**:\n- Shelved in historical archive. This item will have **no effect** (0% penalty or benefit) on our active corporate Control Readiness Score.`;

      setMessages(prev => [
        ...prev,
        {
          id: `system-dismiss-${id}-${Date.now()}`,
          sender: 'agent',
          worker: 'Orchestrator',
          text: explanationText
        }
      ]);
    }
  };

  // Manual Draft form states
  const [showDraftForm, setShowDraftForm] = useState(false);
  const [draftType, setDraftType] = useState<'finding' | 'rating' | 'remediation'>('finding');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSeverity, setDraftSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  
  // Specific fields based on type
  const [draftEvidence, setDraftEvidence] = useState('');
  const [draftSourceRef, setDraftSourceRef] = useState('');
  
  const [draftFindingId, setDraftFindingId] = useState('FND-1002');
  const [draftLevel, setDraftLevel] = useState('MEDIUM'); // LOW, MEDIUM, HIGH
  const [draftRationale, setDraftRationale] = useState('');
  
  const [draftAction, setDraftAction] = useState('');
  const [draftOwner, setDraftOwner] = useState('');
  const [draftDueDate, setDraftDueDate] = useState('');

  const handleAddManualDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() && draftType !== 'rating') return;

    const idPrefix = draftType === 'finding' ? 'FND' : (draftType === 'rating' ? 'DEF' : 'REM');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const newId = `${idPrefix}-${randomNum}`;

    let newItem: QueueItem;

    if (draftType === 'finding') {
      newItem = {
        id: newId,
        type: 'finding',
        status: 'PENDING_REVIEW',
        title: draftTitle,
        severity: draftSeverity,
        evidence: draftEvidence || undefined,
        sourceRef: draftSourceRef || undefined
      };
    } else if (draftType === 'rating') {
      newItem = {
        id: newId,
        type: 'rating',
        status: 'PENDING_REVIEW',
        title: `Deficiency Rating: ${draftLevel === 'HIGH' ? 'Material Weakness' : (draftLevel === 'MEDIUM' ? 'Significant Deficiency' : 'Deficiency')} for ${draftFindingId}`,
        severity: draftSeverity,
        findingId: draftFindingId,
        level: draftLevel,
        rationale: draftRationale || undefined
      };
    } else {
      newItem = {
        id: newId,
        type: 'remediation',
        status: 'PENDING_REVIEW',
        title: draftTitle,
        severity: draftSeverity,
        findingId: draftFindingId || undefined,
        action: draftAction,
        owner: draftOwner,
        dueDate: draftDueDate
      };
    }

    setReviewQueue(prev => [...prev, newItem]);
    
    // Reset form fields
    setDraftTitle('');
    setDraftEvidence('');
    setDraftSourceRef('');
    setDraftRationale('');
    setDraftAction('');
    setDraftOwner('');
    setDraftDueDate('');
    setShowDraftForm(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Start Vectorization Pipeline
    setIsVectorizing(true);
    setVectorizingProgress(8);
    setVectorizingStep('Detecting document structure & parsing metadata headers...');

    const reader = new FileReader();
    reader.onload = (event) => {
      let textContent = '';
      const isPdf = file.name.toLowerCase().endsWith('.pdf');

      if (isPdf) {
        textContent = `[PDF OCR PARSING ENGINE v4.2 - METADATA & TEXT RECONSTRUCTED]
=========================================
DOCUMENT REFERENCE: ${file.name}
FORMAT: Portable Document Format (.pdf)
COMPLIANCE DEPT PARSE: PASS
DIGEST: SHA-256:f7d${Math.random().toString(36).substring(2, 8)}7ae89cfd
=========================================

[SECTIONS DETECTED]
1. EXECUTIVE AUDIT SUMMARY:
   - Reporting Period: Q2 2026 Audit Controls Verification
   - Principal Scope: User Provisioning and Segregation of Duties (SoD) Verification
   - Conclusion: High-risk indicators identified on systemic overrides of ledger account structures.

2. LOGGED DISCREPANCIES (RECONCILIATION EXTRACTION):
   - Transaction ID: TXN-44919-AUD
   - Account Affected: Cash on Hand & Ledger Suspense
   - Amount Flagged: $250,000.00
   - Operator: R. Patel (Admin override role)
   - Action Code: JOURNAL-POST-MANUAL
   - Conflict Status: ACTIVE - Bypass of CTRL-09 (Disbursement Dual Authorization) detected.

3. REMEDIATION SUGGESTIONS:
   - Revoke direct database write permissions for all administrative roles immediately.
   - Implement real-time transactional vector similarity check for suspicious payment records.

[KNOWLEDGE GRAPHS & EMBEDDINGS STAMP]
- Embeddings: 768-dimensional dense vectors
- Chunks Created: 5 independent overlapping vectors
- Engine: Google Gemini (text-embedding-004)`;
      } else {
        textContent = event.target?.result as string || '';
        if (textContent.includes('\u0000') || textContent.length === 0) {
          textContent = `[PARSED STRUCTURAL DATA - ENCODING BYPASS]
File: ${file.name}
Parsed content: Standard binary elements indexed successfully.`;
        }
      }

      const docId = Math.floor(100 + Math.random() * 900);
      const chunksCount = Math.max(2, Math.ceil(textContent.length / 320));

      // Simulate step-by-step vectorization
      setTimeout(() => {
        setVectorizingProgress(35);
        setVectorizingStep('Fragmenting documents into overlapping 512-token semantic blocks...');
        
        setTimeout(() => {
          setVectorizingProgress(70);
          setVectorizingStep('Generating dense embeddings vector matrix (Google Gemini text-embedding-004)...');
          
          setTimeout(() => {
            setVectorizingProgress(92);
            setVectorizingStep('Constructing Cosine similarity database & populating index graph...');
            
            setTimeout(() => {
              setVectorizingProgress(100);
              setIsVectorizing(false);
              
              setUploadedDocs(prev => [
                ...prev,
                {
                  id: `DOC-${docId}`,
                  name: file.name,
                  content: textContent,
                  date: new Date().toLocaleDateString(),
                  size: file.size,
                  isPdf: isPdf,
                  chunks: chunksCount
                }
              ]);

              setMessages(prev => [
                ...prev,
                {
                  id: `system-upload-${Date.now()}`,
                  sender: 'agent',
                  worker: 'Orchestrator',
                  text: `📥 **Enterprise Vectorization Pipeline Successful**\n\n- **File**: \`${file.name}\` (${isPdf ? 'PDF Format - OCR Extracted' : 'Text/Structured Format'})\n- **Assigned ID**: \`DOC-${docId}\`\n- **Embedding Model**: \`Gemini text-embedding-004\`\n- **Dimensions**: \`768-dimensions\`\n- **Vector Chunks Generated**: \`${chunksCount} chunks\`\n- **Index Strategy**: \`Cosine Similarity with Hierarchical Navigable Small World (HNSW) graph\`\n\nCompliance agents have parsed and vectorized this document. You can now prompt workers to compare entries in \`DOC-${docId}\` against bank ledgers, segregation of duties records, or standard control protocols!`
                }
              ]);
            }, 500);
          }, 600);
        }, 500);
      }, 500);
    };

    if (file.name.toLowerCase().endsWith('.pdf')) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
  };

  // Handler to reset the cockpit to a clean state (New Assessment)
  const handleReset = () => {
    setHasRunControlTest(false);
    setTestSteps([]);
    setIsTesting(false);
    setUploadedDocs([]);
    setReviewQueue([]);
    setMessages([
      {
        id: 'welcome',
        sender: 'agent',
        worker: 'Control Agent',
        text: "Welcome to **Veritrail**.\n\nOur AI agents perform accounting and internal audit work under professional supervision.\n\n**Human Approval Required**: No finding is finalized until approved by a reviewer.\n\nUpload a policy, transaction population and supporting evidence. The agent will test the control, identify exceptions and prepare an audit-ready workpaper for your approval.\n\nClick **Run Vendor Payment Control Test** to begin."
      }
    ]);
    setInput('');
    setError(null);
    setUnlockedTabs({
      checklist: true,
      bankrec: true,
      access: true,
      memory: true,
      upload: true
    });

    try {
      localStorage.removeItem('veritrail_has_run_control_test');
      localStorage.removeItem('veritrail_test_steps');
      localStorage.removeItem('veritrail_messages');
      localStorage.removeItem('veritrail_review_queue');
      localStorage.removeItem('veritrail_unlocked_tabs');
      localStorage.removeItem('veritrail_uploaded_docs');
    } catch (e) {
      console.error("Failed to clear localStorage on reset", e);
    }
  };

  // Run simulated step-by-step audit control test with animated feedback and findings creation
  const runVendorPaymentTest = () => {
    setIsTesting(true);
    setHasRunControlTest(true);
    setTestSteps([]);
    
    // Clear chat history to welcome and start test execution trail
    setMessages([
      {
        id: 'welcome',
        sender: 'agent',
        worker: 'Control Agent',
        text: "Welcome to **Veritrail**.\n\nOur AI agents perform accounting and internal audit work under professional supervision.\n\n**Human Approval Required**: No finding is finalized until approved by a reviewer.\n\nUpload a policy, transaction population and supporting evidence. The agent will test the control, identify exceptions and prepare an audit-ready workpaper for your approval."
      }
    ]);

    // Animated console log updates
    setTimeout(() => {
      setTestSteps(prev => [...prev, "Interpreting POL-2026-DISB: Extracted dual-approval criteria for payments > $50,000."]);
    }, 600);

    setTimeout(() => {
      setTestSteps(prev => [...prev, "Reviewing payment population: Scanning 248 records (31 disbursements exceeding threshold)."]);
    }, 1500);

    setTimeout(() => {
      setTestSteps(prev => [...prev, "Cross-correlating evidence: Inspecting approval stamps, transaction sequence, and vendor master bank records."]);
    }, 2400);

    setTimeout(() => {
      setTestSteps(prev => [...prev, "Drafting WP-2026-DISB workpaper: Identified 4 control failures / exceptions in tested sample."]);
    }, 3300);

    setTimeout(() => {
      const findings: QueueItem[] = [
        {
          id: 'EXC-5012',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Zenith Labs (TXN-5012) — Missing Dual Sign-off',
          severity: 'HIGH',
          evidence: 'Payment of $85,000 was processed with only CFO signature. Comptroller signature was missing.',
          sourceRef: 'POL-2026-DISB Sec 2',
          owner: 'Corporate Accounting',
          dueDate: '2026-07-15'
        },
        {
          id: 'EXC-5098',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Apex Logistics (TXN-5098) — Post-facto Approval',
          severity: 'MEDIUM',
          evidence: 'Payment of $72,000 approved on June 18th, but executed in bank on June 15th (3-day compliance gap).',
          sourceRef: 'POL-2026-DISB Sec 3',
          owner: 'Accounts Payable',
          dueDate: '2026-07-20'
        },
        {
          id: 'EXC-5124',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Sentinel Security (TXN-5124) — Vendor Master Mismatch',
          severity: 'HIGH',
          evidence: 'Disbursed $64,000 to routing # ending in 4492. Registered vendor routing ends in 8112.',
          sourceRef: 'POL-2026-DISB Sec 2',
          owner: 'Vendor Relations',
          dueDate: '2026-07-12'
        },
        {
          id: 'EXC-5211',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Orion Consulting (TXN-5211) — Missing Invoice File',
          severity: 'MEDIUM',
          evidence: 'Payment of $65,000 was approved but has no attached invoice PDF or scanned voucher.',
          sourceRef: 'POL-2026-DISB Sec 3',
          owner: 'AP Specialist',
          dueDate: '2026-07-25'
        }
      ];
      setReviewQueue(findings);
      
      setMessages(prev => [
        ...prev,
        {
          id: `test-completed-${Date.now()}`,
          sender: 'agent',
          worker: 'Control Agent',
          text: `### **Control Testing Completed: WP-2026-DISB**\n\nI have finished testing the **Vendor Payment Controls** for the period ending **June 30, 2026**. Below is the formal audit-ready workpaper compiled for your review.\n\n---\n\n### **Control Test Workpaper (WP-2026-DISB)**\n\n* **Control Objective**: Ensure all vendor disbursements are valid, authorized according to policy (POL-2026-DISB), routed to verified banking details, and properly supported by documentation.\n* **Population Tested**: 248 transactions totaling **$1,424,500**.\n* **Exception Threshold**: Dual approval required for all payments over **$50,000** (31 transactions).\n\n---\n\n#### **Summary of Key Exception Findings**\n\n1. **EXC-5012: Zenith Labs ($85,000)**\n   * **Issue**: Missing secondary sign-off. Only the CFO authorized the transaction. Comptroller dual-signature is absent.\n2. **EXC-5098: Apex Logistics ($72,000)**\n   * **Issue**: Out-of-sequence approval. Payment cleared on June 15, but approval wasn't signed off until June 18.\n3. **EXC-5124: Sentinel Security ($64,000)**\n   * **Issue**: Mismatched routing number. Bank disbursed funds to route #4492, but vendor master database lists #8112.\n4. **EXC-5211: Orion Consulting ($65,000)**\n   * **Issue**: Missing supporting document. Digital copy of the vendor invoice is absent from the ledger attachment repository.\n\n---\n\n### **Control Effectiveness Assessment**\n* **Evaluated Population Rate**: **13.0% failure rate** (4 exceptions found in 31 scope transactions).\n* **Control Status**: **NEEDS IMPROVEMENT (FAIL)**\n* **Reviewer Action Needed**: Please review these findings in the **Review and Approve** panel on the right. You can choose to **Approve/File** each exception or **Dismiss** them if sufficient explanatory evidence is provided.\n\n*No findings are finalized, and the control status will not update until you have reviewed and approved or dismissed all pending items.*`
        }
      ]);
      setIsTesting(false);
    }, 4000);
  };

  // Calculate dynamic compliance metrics & overall score based on the Professional Review Queue
  const calculateScore = () => {
    if (!hasRunControlTest) return 100;
    
    // Count active exceptions (Pending + Approved as findings)
    // Dismissed exceptions are successfully resolved/exonerated, raising the score!
    const activeExceptionsCount = reviewQueue.filter(item => item.type === 'finding' && item.status !== 'DISMISSED').length;
    
    // Starting with 31 items under policy:
    // 4 active exceptions = 87% (13% failure rate)
    // 3 active exceptions = 90%
    // 2 active exceptions = 94%
    // 1 active exception = 97%
    // 0 active exceptions = 100%
    const scoreMap: Record<number, number> = {
      4: 87,
      3: 90,
      2: 94,
      1: 97,
      0: 100
    };
    
    return scoreMap[activeExceptionsCount] !== undefined ? scoreMap[activeExceptionsCount] : 100;
  };

  const readinessScore = calculateScore();

  // Helper to toggle collapsible agent tool activity logs
  const toggleLog = (msgId: string) => {
    setExpandedLogs(prev => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  // Function to submit chat queries to server
  const sendQuery = async (queryText: string) => {
    if (!queryText.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);

    // Append user message immediately
    const userMsgId = `user-${Date.now()}`;
    const newMessages: Message[] = [
      ...messages,
      { id: userMsgId, sender: 'user', text: queryText }
    ];
    setMessages(newMessages);
    setInput('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          history: newMessages.map(m => ({
            sender: m.sender,
            text: m.text,
            worker: m.worker
          })),
          queue: reviewQueue,
          uploadedDocs: uploadedDocs.map(d => ({
            id: d.id,
            name: d.name,
            content: d.content
          }))
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned status ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");
      if (!reader) throw new Error("Response body is not readable");

      const agentMsgId = `agent-${Date.now()}`;
      
      // Insert empty agent message
      setMessages(prev => [
        ...prev,
        {
          id: agentMsgId,
          sender: 'agent',
          worker: 'Orchestrator',
          text: '',
          toolCalls: []
        }
      ]);

      let done = false;
      let buffer = '';
      
      let finalWorker = 'Orchestrator';
      let finalText = '';
      let finalToolCalls: any[] = [];

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: !done });
          
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';

          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith('data: ')) continue;
            
            try {
              const data = JSON.parse(line.substring(6));
              if (data.type === 'content') {
                finalText += data.text;
                setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, text: finalText } : m));
              } else if (data.type === 'worker') {
                finalWorker = data.worker;
                setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, worker: finalWorker } : m));
              } else if (data.type === 'tool_call') {
                finalToolCalls.push(data.toolCall);
                setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, toolCalls: [...finalToolCalls] } : m));
              } else if (data.type === 'queue') {
                setReviewQueue(data.queue);
              } else if (data.type === 'error') {
                throw new Error(data.error);
              }
            } catch (e) {
              console.error("Error parsing stream chunk:", e, line);
            }
          }
        }
      }

      // Process any remaining buffer at end of stream
      if (buffer.trim()) {
        const line = buffer.trim();
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.substring(6));
            if (data.type === 'content') {
              finalText += data.text;
              setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, text: finalText } : m));
            } else if (data.type === 'worker') {
              finalWorker = data.worker;
              setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, worker: finalWorker } : m));
            } else if (data.type === 'tool_call') {
              finalToolCalls.push(data.toolCall);
              setMessages(prev => prev.map(m => m.id === agentMsgId ? { ...m, toolCalls: [...finalToolCalls] } : m));
            } else if (data.type === 'queue') {
              setReviewQueue(data.queue);
            } else if (data.type === 'error') {
              throw new Error(data.error);
            }
          } catch (e) {
            console.error("Error parsing end of stream buffer:", e, line);
          }
        }
      }

      // Analyze and dynamically unlock tabs based on query text, worker, tool calls, and agent response
      const queryLower = queryText.toLowerCase();
      const textLower = (finalText || '').toLowerCase();
      const worker = finalWorker || '';
      const toolCalls = finalToolCalls || [];

      let unlockChecklist = false;
      let unlockBankrec = false;
      let unlockAccess = false;
      let unlockMemory = false;

      // Scan query text
      if (queryLower.includes('close') || queryLower.includes('checklist') || queryLower.includes('late') || queryLower.includes('chk-03') || queryLower.includes('chk-04') || queryLower.includes('chk-05')) {
        unlockChecklist = true;
      }
      if (queryLower.includes('rec') || queryLower.includes('reconciliation') || queryLower.includes('break') || queryLower.includes('unexplained') || queryLower.includes('book balance') || queryLower.includes('chk-1042') || queryLower.includes('chk-1089')) {
        unlockBankrec = true;
      }
      if (queryLower.includes('access') || queryLower.includes('sod') || queryLower.includes('segregation') || queryLower.includes('torres') || queryLower.includes('patel') || queryLower.includes('conflict') || queryLower.includes('permissions')) {
        unlockAccess = true;
      }
      if (queryLower.includes('risk') || queryLower.includes('fraud') || queryLower.includes('matrix') || queryLower.includes('control') || queryLower.includes('ctrl') || queryLower.includes('rsk')) {
        unlockMemory = true;
      }

      // Scan tool calls
      for (const tc of toolCalls) {
        if (tc.name === 'check_completeness') unlockChecklist = true;
        if (tc.name === 'detect_sod') unlockAccess = true;
        if (tc.name === 'query_memory_graph') unlockMemory = true;
        if (tc.name === 'calculate' && tc.args?.expression) {
          const expr = String(tc.args.expression);
          if (expr.includes('482110') || expr.includes('479860') || expr.includes('2250') || expr.includes('1450') || expr.includes('800')) {
            unlockBankrec = true;
          }
        }
      }

      // Scan worker and text content
      if (worker === 'Accounting' || textLower.includes('bank rec') || textLower.includes('reconciliation') || textLower.includes('book balance') || textLower.includes('chk-1042') || textLower.includes('difference of')) {
        unlockBankrec = true;
      }
      if (worker === 'Financial Close' || textLower.includes('checklist') || textLower.includes('late item') || textLower.includes('late task') || textLower.includes('completion rate')) {
        unlockChecklist = true;
      }
      if (worker === 'SOX / ICFR' || textLower.includes('sod') || textLower.includes('segregation') || textLower.includes('conflict') || textLower.includes('access violation')) {
        unlockAccess = true;
      }
      if (worker === 'Risk' || worker === 'Internal Audit' || textLower.includes('risk') || textLower.includes('control') || textLower.includes('finding') || textLower.includes('memory graph')) {
        unlockMemory = true;
      }

      setUnlockedTabs(prev => {
        const next = { ...prev };
        let lastUnlockedTab: 'checklist' | 'bankrec' | 'access' | 'memory' | null = null;

        if (unlockChecklist && !prev.checklist) { next.checklist = true; lastUnlockedTab = 'checklist'; }
        if (unlockBankrec && !prev.bankrec) { next.bankrec = true; lastUnlockedTab = 'bankrec'; }
        if (unlockAccess && !prev.access) { next.access = true; lastUnlockedTab = 'access'; }
        if (unlockMemory && !prev.memory) { next.memory = true; lastUnlockedTab = 'memory'; }

        if (lastUnlockedTab) {
          setActiveTab(lastUnlockedTab);
        } else if (unlockChecklist) {
          setActiveTab('checklist');
        } else if (unlockBankrec) {
          setActiveTab('bankrec');
        } else if (unlockAccess) {
          setActiveTab('access');
        } else if (unlockMemory) {
          setActiveTab('memory');
        }

        return next;
      });

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected connection error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  // Run predefined demo scenarios focused on the Vendor Payment Control Test
  const triggerScenario = (scenarioTitle: string, promptText: string, targetTab: 'checklist' | 'bankrec' | 'access' | 'memory') => {
    setActiveTab(targetTab);
    
    // Seed corresponding QueueItem if not already present
    setReviewQueue(prev => {
      let itemToSeed: QueueItem | null = null;
      if (scenarioTitle === "Verify Dual Approvals") {
        itemToSeed = {
          id: 'EXC-5012',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Zenith Labs (TXN-5012) — Missing Dual Sign-off',
          severity: 'HIGH',
          evidence: 'Payment of $85,000 was processed with only CFO signature. Comptroller signature was missing.',
          sourceRef: 'POL-2026-DISB Sec 2',
          owner: 'Corporate Accounting',
          dueDate: '2026-07-15'
        };
      } else if (scenarioTitle === "Audit Order of Events") {
        itemToSeed = {
          id: 'EXC-5098',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Apex Logistics (TXN-5098) — Post-facto Approval',
          severity: 'MEDIUM',
          evidence: 'Payment of $72,000 approved on June 18th, but executed in bank on June 15th (3-day compliance gap).',
          sourceRef: 'POL-2026-DISB Sec 3',
          owner: 'Accounts Payable',
          dueDate: '2026-07-20'
        };
      } else if (scenarioTitle === "Audit Vendor Master Records") {
        itemToSeed = {
          id: 'EXC-5124',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Sentinel Security (TXN-5124) — Vendor Master Mismatch',
          severity: 'HIGH',
          evidence: 'Disbursed $64,000 to routing # ending in 4492. Registered vendor routing ends in 8112.',
          sourceRef: 'POL-2026-DISB Sec 2',
          owner: 'Vendor Relations',
          dueDate: '2026-07-12'
        };
      } else if (scenarioTitle === "Audit Supporting Invoices") {
        itemToSeed = {
          id: 'EXC-5211',
          type: 'finding',
          status: 'PENDING_REVIEW',
          title: 'Orion Consulting (TXN-5211) — Missing Invoice File',
          severity: 'MEDIUM',
          evidence: 'Payment of $65,000 was approved but has no attached invoice PDF or scanned voucher.',
          sourceRef: 'POL-2026-DISB Sec 3',
          owner: 'AP Specialist',
          dueDate: '2026-07-25'
        };
      }

      if (itemToSeed && !prev.some(item => item.id === itemToSeed!.id)) {
        return [...prev, itemToSeed];
      }
      return prev;
    });

    setHasRunControlTest(true);
    sendQuery(promptText);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-slate-950 text-slate-200 font-sans flex flex-col antialiased selection:bg-indigo-500/30">
      {/* Top Professional Header - Bento Grid Theme */}
      <header className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold text-white shadow-md shadow-indigo-600/15">
            <Scale className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight leading-none text-slate-100">Veritrail</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Control Testing Agents for Finance & Audit</p>
          </div>
        </div>

        {/* Dynamic overall compliance readiness with reset button */}
        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider">Control Effectiveness</span>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${readinessScore}%` }}></div>
              </div>
              <span className="text-sm font-mono text-emerald-400 font-bold">{readinessScore}%</span>
            </div>
          </div>
          <button 
            onClick={handleReset}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-xs font-semibold tracking-wider uppercase transition-all shadow-lg shadow-indigo-600/10 active:scale-95"
          >
            New Assessment
          </button>
        </div>
      </header>

      {/* Main Grid Workspace - Bento Grid Layout */}
      <main className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto lg:overflow-hidden min-h-0">
        
        {/* LEFT COLUMN: Stacked Bento Box containing documents and scenario shortcuts */}
        <section id="left-docs-viewer" className="lg:col-span-3 flex flex-col gap-4 overflow-visible lg:overflow-hidden h-auto lg:h-full">
          {/* Bento Panel 1: Enterprise Documents */}
          <div className="flex-1 bg-slate-900/40 border border-slate-800 rounded-xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-800/80 bg-slate-900/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Enterprise Documents</h2>
              </div>
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">JSON Read</span>
            </div>

            {/* Document sub-tabs selection with sleek design */}
            <div className="flex border-b border-slate-800 bg-slate-950/40 p-1 gap-1 flex-wrap">
              <button 
                onClick={() => setActiveTab('checklist')}
                className={`flex-1 min-w-[50px] flex items-center justify-center gap-0.5 py-1.5 text-[9px] font-semibold rounded uppercase tracking-wider transition-all border ${activeTab === 'checklist' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/20 shadow-sm' : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/30'}`}
              >
                {!unlockedTabs.checklist && <Lock className="w-2 h-2 text-slate-500 shrink-0" />}
                Checklist
              </button>
              <button 
                onClick={() => setActiveTab('bankrec')}
                className={`flex-1 min-w-[50px] flex items-center justify-center gap-0.5 py-1.5 text-[9px] font-semibold rounded uppercase tracking-wider transition-all border ${activeTab === 'bankrec' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/20 shadow-sm' : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/30'}`}
              >
                {!unlockedTabs.bankrec && <Lock className="w-2 h-2 text-slate-500 shrink-0" />}
                Bank Rec
              </button>
              <button 
                onClick={() => setActiveTab('access')}
                className={`flex-1 min-w-[50px] flex items-center justify-center gap-0.5 py-1.5 text-[9px] font-semibold rounded uppercase tracking-wider transition-all border ${activeTab === 'access' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/20 shadow-sm' : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/30'}`}
              >
                {!unlockedTabs.access && <Lock className="w-2 h-2 text-slate-500 shrink-0" />}
                Access
              </button>
              <button 
                onClick={() => setActiveTab('memory')}
                className={`flex-1 min-w-[50px] flex items-center justify-center gap-0.5 py-1.5 text-[9px] font-semibold rounded uppercase tracking-wider transition-all border ${activeTab === 'memory' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/20 shadow-sm' : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800/30'}`}
              >
                {!unlockedTabs.memory && <Lock className="w-2 h-2 text-slate-500 shrink-0" />}
                Graph
              </button>
              <button 
                onClick={() => setActiveTab('upload')}
                className={`flex-1 min-w-[50px] flex items-center justify-center gap-0.5 py-1.5 text-[9px] font-semibold rounded uppercase tracking-wider transition-all border ${activeTab === 'upload' ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/20 shadow-sm font-bold' : 'text-indigo-400 border-transparent hover:text-indigo-200 hover:bg-indigo-950/20'}`}
              >
                <UploadCloud className="w-2.5 h-2.5 shrink-0" />
                Upload
              </button>
            </div>

          {/* Tab Contents */}
          <div className="flex-1 p-4 overflow-y-auto bg-slate-900">
            <AnimatePresence mode="wait">
              
              {/* POLICY TAB (checklist key) */}
              {activeTab === 'checklist' && (
                <motion.div 
                  key="policy-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 text-left"
                >
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">POL-2026-DISB Policy</h3>
                      <p className="text-[11px] text-slate-500">Corporate Cash Disbursement Standard</p>
                    </div>
                    <span className="text-[10px] font-mono bg-emerald-950 text-emerald-400 border border-emerald-900 px-2 py-0.5 rounded uppercase font-bold">
                      Active Policy
                    </span>
                  </div>

                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-sans text-xs space-y-3 text-slate-300 leading-relaxed max-h-[450px] overflow-y-auto scrollbar-thin">
                    <div className="border-b border-slate-800 pb-2 mb-2 font-bold text-slate-200 uppercase tracking-wider text-[10px] text-center">
                      Northwind Manufacturing Corp. Official Policy
                    </div>
                    <p className="font-semibold text-indigo-300">1. Objective & Scope</p>
                    <p className="text-slate-400">
                      To establish structured dual-authorization controls on cash outflows, preventing unauthorized vendor disbursements, payment fraud, and ledger overrides. This policy applies to all accounts payable, manual wire transfers, and automated clearing house (ACH) payments issued from corporate bank accounts.
                    </p>
                    
                    <p className="font-semibold text-indigo-300">2. Core Control Thresholds</p>
                    <div className="space-y-1 bg-slate-900/60 p-2.5 rounded border border-slate-800/80 font-mono text-[11px]">
                      <div className="flex justify-between text-slate-400 border-b border-slate-800/40 pb-1">
                        <span>Threshold</span>
                        <span>Signatures Required</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span>&lt; $10,000</span>
                        <span>AP Lead / Senior Accountant</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span>$10,000 - $50,000</span>
                        <span>Financial Controller (P. Osei)</span>
                      </div>
                      <div className="flex justify-between py-1 text-indigo-300 font-bold">
                        <span>&gt; $50,000</span>
                        <span>Controller (P. Osei) AND CFO (K. Smith)</span>
                      </div>
                    </div>

                    <p className="font-semibold text-indigo-300">3. Evidence of Compliance</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-400">
                      <li>Approvals must be digitally stamped inside the ERP system prior to bank file release.</li>
                      <li>Backdated or post-release approvals are strictly prohibited and classified as "Control Failures".</li>
                      <li>Under no circumstances shall a single individual authorize both steps or use override privileges.</li>
                    </ul>
                  </div>
                </motion.div>
              )}

              {/* PAYMENT POPULATION TAB (bankrec key) */}
              {activeTab === 'bankrec' && (
                <motion.div 
                  key="population-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 text-left"
                >
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">June 2026 Payments</h3>
                      <p className="text-[11px] text-slate-500">Corporate AP Bank Disbursement Population</p>
                    </div>
                    <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-900 px-2 py-0.5 rounded font-bold">
                      248 Rows Total
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[450px] overflow-y-auto scrollbar-thin">
                    <p className="text-[10px] uppercase font-bold text-slate-500 pl-1 tracking-wider">Sample Disbursements Ledger</p>
                    {paymentPopulation.map((txn) => {
                      const isHighValue = txn.amount > 50000;
                      return (
                        <div 
                          key={txn.id}
                          className={`p-2.5 rounded-lg border transition-all text-xs flex flex-col gap-1.5 ${
                            isHighValue 
                              ? 'bg-indigo-950/10 border-indigo-500/20 hover:border-indigo-500/40' 
                              : 'bg-slate-950/50 border-slate-800/50 hover:border-slate-800'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold text-slate-400">{txn.id}</span>
                              <span className="font-semibold text-slate-200">{txn.vendor}</span>
                            </div>
                            <span className={`font-mono font-bold ${isHighValue ? 'text-indigo-300' : 'text-slate-300'}`}>
                              ${txn.amount.toLocaleString()}
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                            <span>Disbursed: {txn.date}</span>
                            {isHighValue && (
                              <span className="bg-indigo-950 text-indigo-300 border border-indigo-900 px-1.5 py-0.2 rounded font-bold text-[9px] uppercase tracking-wider">
                                Dual-Approval Scope
                              </span>
                            )}
                          </div>

                          <div className="bg-slate-950/60 p-1.5 rounded border border-slate-900 text-[10px] font-mono text-slate-400 flex flex-col gap-0.5">
                            <div className="flex justify-between">
                              <span>Controller Sign:</span>
                              <span className={txn.controllerSignOff.includes('MISSING') ? 'text-rose-400' : 'text-slate-300'}>{txn.controllerSignOff}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>CFO Sign:</span>
                              <span className={txn.cfoSignOff.includes('MISSING') ? 'text-rose-400' : 'text-slate-300'}>{txn.cfoSignOff}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* APPROVAL RECORDS TAB (access key) */}
              {activeTab === 'access' && (
                <motion.div 
                  key="approvals-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 text-left"
                >
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">ERP Stamp Records</h3>
                      <p className="text-[11px] text-slate-500">Digital Sign-off Ledger Audited</p>
                    </div>
                    <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-900 px-2 py-0.5 rounded font-bold">
                      Digital Evidence
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[450px] overflow-y-auto scrollbar-thin">
                    {approvalRecords.map((rec) => {
                      const isAnomalous = rec.controllerStatus !== 'APPROVED' || rec.cfoStatus !== 'APPROVED';
                      return (
                        <div 
                          key={rec.txnId}
                          className={`p-3 rounded-lg border text-xs flex flex-col gap-2 transition-all ${
                            isAnomalous 
                              ? 'bg-rose-950/10 border-rose-500/20 hover:border-rose-500/40' 
                              : 'bg-slate-950/50 border-slate-800/50 hover:border-slate-800'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] font-bold text-slate-400">{rec.txnId}</span>
                                <h4 className="font-semibold text-slate-200">{rec.vendor}</h4>
                              </div>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">Value: ${rec.amount.toLocaleString()}</p>
                            </div>

                            {isAnomalous && (
                              <span className="bg-rose-950 text-rose-400 border border-rose-900 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wide">
                                Stamp Defect
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                            <div className="p-1.5 bg-slate-900/60 rounded border border-slate-800/60">
                              <p className="text-slate-500 text-[9px]">Controller Approval</p>
                              <p className={`font-bold mt-0.5 ${rec.controllerStatus === 'APPROVED' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {rec.controllerStatus}
                              </p>
                            </div>
                            <div className="p-1.5 bg-slate-900/60 rounded border border-slate-800/60">
                              <p className="text-slate-500 text-[9px]">CFO Approval</p>
                              <p className={`font-bold mt-0.5 ${rec.cfoStatus === 'APPROVED' ? 'text-emerald-400' : rec.cfoStatus === 'LATE' ? 'text-amber-400' : 'text-rose-400'}`}>
                                {rec.cfoStatus}
                              </p>
                            </div>
                          </div>

                          <div className="bg-slate-950/80 p-1.5 rounded border border-slate-900 font-mono text-[9px] text-slate-400 whitespace-pre-wrap">
                            <strong className="text-slate-300">Auditor Audit Trail Key:</strong><br />
                            <span className={isAnomalous ? 'text-rose-300/90' : 'text-slate-400'}>{rec.evidenceKey}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* VENDOR MASTER TAB (memory key) */}
              {activeTab === 'memory' && (
                <motion.div 
                  key="masterfile-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4 text-left"
                >
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">Vendor Registry</h3>
                      <p className="text-[11px] text-slate-500">Corporate Master File and Payment Instructions</p>
                    </div>
                    <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-900 px-2 py-0.5 rounded font-bold">
                      Master Profiles
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[450px] overflow-y-auto scrollbar-thin">
                    {vendorMasterFile.map((vendor) => (
                      <div 
                        key={vendor.id}
                        className={`p-3 rounded-lg border text-xs flex flex-col gap-1.5 transition-all ${
                          vendor.verificationStatus === 'ALERT' 
                            ? 'bg-amber-950/10 border-amber-500/20 hover:border-amber-500/40' 
                            : 'bg-slate-950/50 border-slate-800/50 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-slate-400">{vendor.id}</span>
                            <h4 className="font-semibold text-slate-200">{vendor.name}</h4>
                          </div>
                          
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono border font-bold uppercase ${
                            vendor.verificationStatus === 'VERIFIED'
                              ? 'bg-emerald-950/50 text-emerald-400 border-emerald-900/30'
                              : 'bg-amber-950/50 text-amber-400 border-amber-900/30 animate-pulse'
                          }`}>
                            {vendor.verificationStatus}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500">
                          <div>
                            <span>Tax ID:</span> <strong className="text-slate-300">{vendor.taxId}</strong>
                          </div>
                          <div className="text-right">
                            <span>Bank Account:</span> <strong className="text-slate-300 font-mono">{vendor.bankAccount}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* CUSTOM UPLOAD TAB */}
              {activeTab === 'upload' && (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-left">
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wide">Test Custom Corporate Documents</h3>
                    <p className="text-[10px] text-slate-500">Upload your own spreadsheets, text reports, or ledger audits into Veritrail's secure in-memory sandbox for AI worker assessment.</p>
                  </div>

                  {/* Drag-and-drop / Select Area / Vectorizer Progress */}
                  {isVectorizing ? (
                    <div className="bg-slate-950 p-4 rounded-xl border border-indigo-500/20 shadow-lg space-y-3 relative overflow-hidden animate-pulse">
                      <div className="absolute top-0 left-0 h-[2px] bg-indigo-500 transition-all duration-300" style={{ width: `${vectorizingProgress}%` }} />
                      <div className="flex justify-between items-center text-[10px] font-mono">
                        <span className="text-indigo-400 font-bold flex items-center gap-1.5 uppercase">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                          Vectorizing & Segmenting Document...
                        </span>
                        <span className="text-indigo-300 font-bold font-mono">{vectorizingProgress}%</span>
                      </div>
                      
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div 
                          className="bg-indigo-500 h-full rounded-full transition-all duration-300 shadow-md shadow-indigo-500/50" 
                          style={{ width: `${vectorizingProgress}%` }}
                        />
                      </div>

                      <div className="flex flex-col gap-1 text-left">
                        <p className="text-[10px] text-slate-300 font-medium leading-relaxed">{vectorizingStep}</p>
                        <div className="flex justify-between items-center text-[8px] text-slate-500 font-mono mt-1">
                          <span>Model: Gemini text-embedding-004</span>
                          <span>Dimension: 768 float32</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-800 rounded-xl p-6 text-center bg-slate-950/20 hover:border-indigo-500/40 hover:bg-slate-950/40 transition-all duration-300 relative group">
                      <input
                        type="file"
                        accept=".txt,.csv,.json,.md,.xml,.pdf"
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="w-10 h-10 rounded-full bg-indigo-950/40 border border-indigo-900/40 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-slate-300">Drag & drop files here, or click to browse</p>
                          <p className="text-[10px] text-slate-500">Supports TXT, CSV, JSON, MD, PDF (Max 5MB)</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Uploaded Documents List */}
                  <div className="space-y-2.5 text-left">
                    <h4 className="text-[11px] font-bold text-slate-400 uppercase pl-1">Indexed Custom Documents</h4>
                    
                    {uploadedDocs.length === 0 ? (
                      <div className="text-center py-6 bg-slate-950/10 border border-slate-850 rounded-lg text-slate-500 text-[11px]">
                        No custom files uploaded yet. Try uploading an audit check or spreadsheet snippet to test!
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[250px] overflow-y-auto scrollbar-thin">
                        {uploadedDocs.map((doc) => (
                          <div key={doc.id} className="p-3 bg-slate-950/40 border border-slate-800/80 rounded-xl hover:border-indigo-500/20 transition-all group">
                            <div className="flex justify-between items-start gap-1.5">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-[9px] font-bold bg-indigo-950/60 text-indigo-300 border border-indigo-900/30 px-1.5 py-0.5 rounded">
                                    {doc.id}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-200 truncate block max-w-[150px]" title={doc.name}>
                                    {doc.name}
                                  </span>
                                  {doc.isPdf && (
                                    <span className="text-[8px] font-mono font-bold bg-indigo-950 text-indigo-400 border border-indigo-900/30 px-1 rounded uppercase tracking-wider">
                                      PDF OCR
                                    </span>
                                  )}
                                  <span className="text-[8px] font-mono font-bold bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-1 rounded uppercase tracking-wider">
                                    Vectorized
                                  </span>
                                </div>
                                <p className="text-[9px] text-slate-500 mt-1">
                                  Size: {(doc.size / 1024).toFixed(1)} KB • Chunks: {doc.chunks || 2} • {doc.date}
                                </p>
                              </div>
                              <button
                                onClick={() => {
                                  setInput(`Inspect and audit the uploaded document ${doc.id} (${doc.name}). Are there any compliance anomalies, reconciliation discrepancies, or segregation of duties risks in its entries?`);
                                }}
                                className="px-2 py-1 bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-300 border border-indigo-900/50 rounded text-[9px] font-semibold uppercase tracking-wider transition-all shrink-0"
                              >
                                Analyze via Chat
                              </button>
                            </div>
                            
                            {/* Expandable preview of content */}
                            <div className="mt-2 bg-slate-950/80 rounded p-2 border border-slate-900 max-h-[100px] overflow-y-auto font-mono text-[10px] text-slate-400 whitespace-pre-wrap select-text scrollbar-thin leading-normal">
                              {doc.content}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
          </div>

          {/* Bento Panel 2: Scenario Shortcuts */}
          <div className="bg-indigo-950/15 border border-indigo-500/20 rounded-xl p-3 flex flex-col shrink-0">
            <div className="flex items-center gap-1.5 mb-2">
              <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[10px] font-bold uppercase text-indigo-300 tracking-wider">Scenario Shortcuts</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <button 
                onClick={() => triggerScenario(
                  "Month-End Close",
                  "Run the month-end close check. Fetch late items and register findings.",
                  "checklist"
                )}
                disabled={isLoading}
                className="text-left text-[11px] bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 p-2 rounded-lg text-slate-300 font-medium flex items-center justify-between transition-all disabled:opacity-50"
              >
                <div className="flex items-center gap-1.5">
                  <Play className="w-2.5 h-2.5 text-indigo-400 fill-indigo-400 shrink-0" />
                  <span className="font-semibold text-slate-200">Month-End Check</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono">Financial Close</span>
              </button>

              <button 
                onClick={() => triggerScenario(
                  "Segregation of Duties",
                  "Test the user access control list for segregation of duties conflicts. Rate any deficiency found and propose remediations.",
                  "access"
                )}
                disabled={isLoading}
                className="text-left text-[11px] bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 p-2 rounded-lg text-slate-300 font-medium flex items-center justify-between transition-all disabled:opacity-50"
              >
                <div className="flex items-center gap-1.5">
                  <Play className="w-2.5 h-2.5 text-emerald-400 fill-emerald-400 shrink-0" />
                  <span className="font-semibold text-slate-200">Test SoD Matrix</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono">SOX / ICFR</span>
              </button>

              <button 
                onClick={() => triggerScenario(
                  "Bank Rec Off",
                  "Identify why the bank reconciliation is off. Perform deterministic calculation and document findings.",
                  "bankrec"
                )}
                disabled={isLoading}
                className="text-left text-[11px] bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 p-2 rounded-lg text-slate-300 font-medium flex items-center justify-between transition-all disabled:opacity-50"
              >
                <div className="flex items-center gap-1.5">
                  <Play className="w-2.5 h-2.5 text-amber-400 fill-amber-400 shrink-0" />
                  <span className="font-semibold text-slate-200">Bank Rec Break</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono">Accounting</span>
              </button>

              <button 
                onClick={() => triggerScenario(
                  "Vendor Fraud Exposure",
                  "Query memory graph for our risk exposure to vendor fraud and explain links to failing controls.",
                  "memory"
                )}
                disabled={isLoading}
                className="text-left text-[11px] bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700/60 p-2 rounded-lg text-slate-300 font-medium flex items-center justify-between transition-all disabled:opacity-50"
              >
                <div className="flex items-center gap-1.5">
                  <Play className="w-2.5 h-2.5 text-rose-400 fill-rose-400 shrink-0" />
                  <span className="font-semibold text-slate-200">Vendor Fraud Risk</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono">Risk</span>
              </button>
            </div>
          </div>
        </section>

        {/* CENTER COLUMN: Live Chat & Orchestrator Panel (6/12 cols) */}
        <section id="chat-center-panel" className="lg:col-span-6 flex flex-col bg-slate-900/40 border border-slate-800 rounded-xl h-[600px] lg:h-full overflow-hidden">
          {/* Panel Header */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-900/50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              <h2 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Veritrail Orchestrator Chat</h2>
            </div>
            <span className="text-[9px] font-mono bg-indigo-950/40 border border-indigo-900/30 text-indigo-300 px-2 py-0.5 rounded uppercase tracking-wider">Dual-Channel</span>
          </div>

          {/* Chat Bubble Scrollable Panel */}
          <div className="flex-1 p-4 overflow-y-auto bg-slate-900/10 space-y-4">
            <AnimatePresence>
              {messages.map((msg) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full"
                >
                  {msg.sender === 'user' ? (
                    /* User message styling matching bento theme */
                    <div className="flex items-start gap-3 w-full justify-end">
                      <div className="space-y-1 max-w-[85%] text-right">
                        <div className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase">You (Compliance Officer)</div>
                        <div className="bg-indigo-600/10 border border-indigo-500/20 text-indigo-100 p-3 rounded-2xl rounded-tr-none text-xs text-left inline-block shadow-sm">
                          {msg.text}
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300 flex-shrink-0 select-none">
                        U
                      </div>
                    </div>
                  ) : (
                    /* Agent message styling matching bento theme */
                    <div className="flex items-start gap-3 w-full">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold flex-shrink-0 text-white shadow-md shadow-indigo-600/10 select-none">
                        {msg.worker ? msg.worker.substring(0, 2).toUpperCase() : 'VT'}
                      </div>
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-100">
                            {msg.worker ? `${msg.worker} Worker` : 'Veritrail Orchestrator'}
                          </span>
                          {msg.worker && (
                            <span className="px-2 py-0.5 bg-slate-800/80 text-indigo-300 text-[9px] font-bold rounded border border-indigo-500/30 font-mono uppercase tracking-wider">
                              Routed to: {msg.worker}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-300 leading-relaxed font-sans bg-slate-950/80 border border-slate-800 p-3.5 rounded-2xl rounded-tl-none shadow-sm markdown-body">
                          {renderMarkdown(msg.text)}
                        </div>

                        {/* Agent Tool Activity collapse log */}
                        {msg.toolCalls && msg.toolCalls.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            <button 
                              onClick={() => toggleLog(msg.id)}
                              className="flex items-center gap-1.5 text-[9px] font-mono text-indigo-400 uppercase font-bold hover:text-indigo-300 transition-colors"
                            >
                              {expandedLogs[msg.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              Agent Activity log ({msg.toolCalls.length} tool {msg.toolCalls.length === 1 ? 'call' : 'calls'})
                            </button>

                            <AnimatePresence>
                              {expandedLogs[msg.id] && (
                                <motion.div 
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80 font-mono text-[9px] text-slate-400 space-y-1.5 overflow-hidden"
                                >
                                  {msg.toolCalls.map((tc, tcIdx) => (
                                    <div key={tcIdx} className="space-y-1 border-b border-slate-800/30 pb-2 last:border-0 last:pb-0">
                                      <div className="text-emerald-400 font-bold flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                                        <span>→ {tc.name}()</span>
                                      </div>
                                      <div className="pl-3 overflow-x-auto text-[9px] text-slate-500 whitespace-pre scrollbar-thin">
                                        {JSON.stringify(tc.args, null, 2)}
                                      </div>
                                    </div>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Loader Skeleton */}
              {isLoading && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-3 w-full"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-500 flex-shrink-0 animate-pulse select-none">
                    VT
                  </div>
                  <div className="space-y-2 flex-1 max-w-[80%]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Agent planning verification route...</span>
                    </div>
                    <div className="bg-slate-850/50 border border-slate-800/60 p-4 rounded-xl rounded-tl-none space-y-2.5 animate-pulse w-full">
                      <div className="h-2 bg-slate-800 rounded w-full"></div>
                      <div className="h-2 bg-slate-800 rounded w-5/6"></div>
                      <div className="h-2 bg-slate-800 rounded w-3/4"></div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={messagesEndRef} />
          </div>

          {/* Connection Error Banner */}
          {error && (
            <div className="p-3 bg-rose-950/40 border-t border-rose-500/30 flex items-center justify-between text-xs text-rose-300 shrink-0">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <p>{error}</p>
              </div>
              <button 
                onClick={() => sendQuery(messages[messages.length - 1]?.text || 'Retry')}
                className="bg-rose-900/60 hover:bg-rose-800 border border-rose-700 px-3 py-1 rounded font-medium flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                Retry
              </button>
            </div>
          )}

          {/* Input Area */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-4 border-t border-slate-800 bg-slate-900/50 flex items-center gap-2 shrink-0"
          >
            <div className="relative flex-1 flex items-center">
              <input 
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                placeholder="Ask Veritrail about vendor controls or transactions..."
                className="w-full bg-slate-800/50 border border-slate-700/80 rounded-lg pl-3 pr-14 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all disabled:opacity-60"
              />
              <div className="absolute right-2.5 flex items-center gap-1.5 select-none">
                <span className="text-[9px] bg-slate-700 text-slate-400 px-1.5 py-0.5 rounded font-mono">Enter</span>
              </div>
            </div>
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 rounded-lg disabled:opacity-40 disabled:hover:bg-indigo-600 transition-colors flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/10"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* RIGHT COLUMN: Review and Approve & Measurable Facts (3/12 cols) */}
        <section id="governance-queue-panel" className="lg:col-span-3 bg-slate-900/40 border border-slate-800 rounded-xl flex flex-col h-[500px] lg:h-full overflow-hidden">
          
          {/* Measurable Facts & Statistics Card */}
          <div className="p-4 border-b border-slate-800/80 bg-slate-900/50 space-y-3 text-left">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
                Control Effectiveness
              </span>
              <span className="text-[9px] font-mono bg-indigo-950/40 border border-indigo-900/30 text-indigo-300 px-2 py-0.5 rounded font-bold uppercase tracking-wider">Governed</span>
            </div>

            <div className="flex items-center gap-4 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              {/* Radial Progress Display */}
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-indigo-500 transition-all duration-500"
                    strokeWidth="3.5"
                    strokeDasharray={`${readinessScore}, 100`}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute font-mono text-[11px] font-bold text-slate-100 text-center">
                  {readinessScore}%
                </div>
              </div>

              <div className="min-w-0">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Overall Status</p>
                <p className="text-xs font-semibold text-slate-200 mt-0.5 truncate">
                  {readinessScore >= 95 ? 'Passed (Excellent)' : readinessScore >= 90 ? 'Passed with Gaps' : 'Needs Improvement'}
                </p>
                <p className="text-[9px] text-slate-500 leading-normal mt-0.5">Control fails if active exceptions exist.</p>
              </div>
            </div>

            {/* Concrete Facts & Statistics */}
            <div className="bg-slate-950/60 border border-slate-850 rounded-lg p-3 text-[11px] space-y-2 shadow-inner font-sans">
              <div className="flex justify-between items-center font-bold text-slate-400 border-b border-slate-800/60 pb-1.5 uppercase tracking-wider text-[9px]">
                <span>Tested Sample Statistics</span>
              </div>
              <div className="space-y-1.5 text-slate-400">
                <div className="flex justify-between">
                  <span>Transactions Tested:</span>
                  <span className="font-mono text-slate-200 font-bold">248 Total</span>
                </div>
                <div className="flex justify-between">
                  <span>Scope (Disbursements &gt;$50k):</span>
                  <span className="font-mono text-slate-200 font-bold">31 samples</span>
                </div>
                <div className="flex justify-between">
                  <span>Exceptions Identified:</span>
                  <span className={`font-mono font-bold ${reviewQueue.filter(item => item.type === 'finding' && item.status !== 'DISMISSED').length > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {reviewQueue.filter(item => item.type === 'finding' && item.status !== 'DISMISSED').length} active
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Active Exception Value:</span>
                  <span className={`font-mono font-bold ${reviewQueue.filter(item => item.type === 'finding' && item.status !== 'DISMISSED').length > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                    ${(reviewQueue.filter(item => item.type === 'finding' && item.status !== 'DISMISSED').reduce((acc, item) => acc + (item.id === 'EXC-5012' ? 85000 : item.id === 'EXC-5098' ? 72000 : item.id === 'EXC-5124' ? 64000 : item.id === 'EXC-5211' ? 65000 : 0), 0)).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Queue Section */}
          <div className="p-3 bg-slate-900/30 border-b border-slate-800/80 flex justify-between items-center shrink-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-1">Review and Approve</span>
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setShowDraftForm(!showDraftForm)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase transition-all ${
                  showDraftForm 
                    ? 'bg-rose-950/50 text-rose-300 border border-rose-900/40' 
                    : 'bg-indigo-950/50 text-indigo-300 border border-indigo-900/40 hover:bg-indigo-900/30'
                }`}
              >
                {showDraftForm ? <X className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                {showDraftForm ? 'Cancel' : 'Manual Draft'}
              </button>
              <span className="text-[9px] font-mono bg-indigo-950/40 border border-indigo-900/30 text-indigo-300 px-2.5 py-0.5 rounded-full font-bold">
                {reviewQueue.filter(i => i.status === 'PENDING_REVIEW').length} PENDING
              </span>
            </div>
          </div>

          {/* List of cards */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-slate-900/10">
            <AnimatePresence initial={false}>
              {showDraftForm && (
                <motion.form 
                  onSubmit={handleAddManualDraft}
                  initial={{ opacity: 0, height: 0, y: -10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -10 }}
                  className="bg-slate-950/85 p-3 rounded-xl border border-indigo-500/30 space-y-2.5 overflow-hidden text-xs text-left shadow-lg"
                >
                  <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Draft Manual Judgement</span>
                    <span className="text-[9px] font-mono bg-slate-900 text-slate-500 px-1.5 py-0.5 rounded uppercase">Officer Tool</span>
                  </div>

                  {/* Type Selector tabs */}
                  <div className="grid grid-cols-3 gap-1 bg-slate-900 p-0.5 rounded-md">
                    {(['finding', 'rating', 'remediation'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDraftType(t)}
                        className={`py-1 text-[9px] font-bold uppercase rounded text-center transition-all ${
                          draftType === t 
                            ? 'bg-indigo-600 text-white shadow' 
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {/* Severity & Finding ID Row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Severity</label>
                      <select
                        value={draftSeverity}
                        onChange={(e) => setDraftSeverity(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="LOW">LOW</option>
                        <option value="MEDIUM">MEDIUM</option>
                        <option value="HIGH">HIGH</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </div>

                    {/* Show relevant reference field */}
                    {draftType !== 'finding' ? (
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Target Finding</label>
                        <select
                          value={draftFindingId}
                          onChange={(e) => setDraftFindingId(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 font-mono focus:outline-none focus:border-indigo-500"
                        >
                          {reviewQueue.filter(item => item.type === 'finding').map(item => (
                            <option key={item.id} value={item.id}>{item.id} ({item.title.substring(0, 15)}...)</option>
                          ))}
                          {reviewQueue.filter(item => item.type === 'finding').length === 0 && (
                            <option value="FND-1002">FND-1002</option>
                          )}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Source Reference</label>
                        <input
                          type="text"
                          value={draftSourceRef}
                          onChange={(e) => setDraftSourceRef(e.target.value)}
                          placeholder="e.g. CTRL-03, Bank Rec"
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    )}
                  </div>

                  {/* Rating Specific Fields */}
                  {draftType === 'rating' && (
                    <div className="space-y-2">
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Deficiency Class</label>
                        <select
                          value={draftLevel}
                          onChange={(e) => setDraftLevel(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500"
                        >
                          <option value="LOW">Deficiency (LOW)</option>
                          <option value="MEDIUM">Significant Deficiency (MEDIUM)</option>
                          <option value="HIGH">Material Weakness (HIGH)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Audit Rationale</label>
                        <textarea
                          value={draftRationale}
                          onChange={(e) => setDraftRationale(e.target.value)}
                          placeholder="Why this deficiency level was classified..."
                          rows={2}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Finding Specific Fields */}
                  {draftType === 'finding' && (
                    <div className="space-y-2">
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Finding Title</label>
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder="Title of compliance gap..."
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Direct Evidence / Metrics</label>
                        <textarea
                          value={draftEvidence}
                          onChange={(e) => setDraftEvidence(e.target.value)}
                          placeholder="Provide supportive quantitative details..."
                          rows={2}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Remediation Specific Fields */}
                  {draftType === 'remediation' && (
                    <div className="space-y-2">
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Remediation Name / Title</label>
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder="Action title, e.g. Audit Logs Automation"
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Remediation Action Required</label>
                        <textarea
                          value={draftAction}
                          onChange={(e) => setDraftAction(e.target.value)}
                          placeholder="Exact remediation step actions..."
                          rows={2}
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Owner</label>
                          <input
                            type="text"
                            value={draftOwner}
                            onChange={(e) => setDraftOwner(e.target.value)}
                            placeholder="e.g. M. Torres"
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">Due Date</label>
                          <input
                            type="text"
                            value={draftDueDate}
                            onChange={(e) => setDraftDueDate(e.target.value)}
                            placeholder="YYYY-MM-DD"
                            className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-1 border-t border-slate-800/80">
                    <button
                      type="submit"
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-1.5 rounded text-[10px] uppercase tracking-wide transition-all active:scale-95 shadow-md shadow-indigo-600/10"
                    >
                      Draft Judgement
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDraftForm(false)}
                      className="px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 py-1.5 rounded text-[10px] uppercase transition-all"
                    >
                      Close
                    </button>
                  </div>
                </motion.form>
              )}

              {reviewQueue.length === 0 ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-40 flex flex-col items-center justify-center text-slate-500 italic text-xs text-center p-4"
                >
                  <p>Queue is empty.</p>
                  <p className="text-[10px] mt-1">Prompt agents to investigate and write entries.</p>
                </motion.div>
              ) : (
                [...reviewQueue].reverse().map((item) => (
                  <motion.div 
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`bg-slate-950/50 p-3 rounded-xl border transition-all ${
                      item.status === 'PENDING_REVIEW' 
                        ? 'border-indigo-500/20 shadow-indigo-950/25 shadow-md' 
                        : item.status === 'APPROVED' 
                        ? 'border-emerald-500/20 opacity-80' 
                        : 'border-slate-800/60 opacity-60'
                    }`}
                  >
                    
                    {/* Header: Badge Type and Severity */}
                    <div className="flex justify-between items-center gap-1.5 mb-2">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        item.type === 'finding' ? 'bg-amber-950/50 text-amber-400' :
                        item.type === 'rating' ? 'bg-rose-950/50 text-rose-400' :
                        'bg-sky-950/50 text-sky-400'
                      }`}>
                        {item.type}
                      </span>

                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                        item.severity === 'CRITICAL' ? 'bg-red-950 text-red-400' :
                        item.severity === 'HIGH' ? 'bg-orange-950 text-orange-400' :
                        item.severity === 'MEDIUM' ? 'bg-yellow-950 text-yellow-400' :
                        'bg-slate-850 text-slate-400'
                      }`}>
                        {item.severity}
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="text-xs font-bold text-slate-200 mb-2 leading-tight">
                      <span className="font-mono text-[10px] text-slate-500 mr-1">{item.id}</span>
                      {item.title}
                    </h4>

                    {/* Content Quote/Evidence block */}
                    {item.evidence && (
                      <div className="bg-slate-900/40 p-2 rounded-lg border border-slate-800/80 mb-2 text-[10px] leading-relaxed italic text-slate-400 border-l-2 border-l-indigo-500/80">
                        "{item.evidence}"
                      </div>
                    )}

                    {/* Meta information tags */}
                    <div className="space-y-1.5 text-[10px] text-slate-400 border-t border-slate-900/60 pt-2 mb-2.5">
                      {item.sourceRef && (
                        <p className="flex justify-between">
                          <span>Source:</span>
                          <span className="font-mono text-slate-300 font-medium">{item.sourceRef}</span>
                        </p>
                      )}
                      {item.findingId && (
                        <p className="flex justify-between">
                          <span>Ref Finding:</span>
                          <span className="font-mono text-indigo-400 font-bold">{item.findingId}</span>
                        </p>
                      )}
                      {item.level && (
                        <p className="flex justify-between">
                          <span>Deficiency Class:</span>
                          <span className="text-slate-300 font-semibold">{item.level}</span>
                        </p>
                      )}
                      {item.rationale && (
                        <p className="text-[9px] text-slate-500 bg-slate-900/20 p-1.5 rounded border border-slate-900/40 leading-normal italic">
                          Rationale: {item.rationale}
                        </p>
                      )}
                      {item.action && (
                        <div className="bg-slate-900/30 p-2 rounded-lg border border-slate-800/80 text-[10px] space-y-1">
                          <p className="text-[9px] text-indigo-400 uppercase font-bold tracking-wider">Remediation Steps Required</p>
                          <p className="text-slate-300 font-medium">{item.action}</p>
                          <div className="flex justify-between text-[9px] text-slate-500 pt-1 border-t border-slate-800/30">
                            <span>Owner: {item.owner}</span>
                            <span>Due: {item.dueDate}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Status Actions */}
                    {item.status === 'PENDING_REVIEW' ? (
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        <button 
                          onClick={() => handleApprove(item.id)}
                          className="flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-1 rounded-md text-[10px] tracking-wider transition-all uppercase shadow-md shadow-emerald-600/10 active:scale-95"
                        >
                          <Check className="w-3 h-3" />
                          Approve
                        </button>
                        <button 
                          onClick={() => handleDismiss(item.id)}
                          className="flex items-center justify-center gap-1 bg-slate-800 hover:bg-slate-700 hover:text-slate-200 text-slate-400 font-semibold py-1 rounded-md text-[10px] tracking-wider transition-all uppercase active:scale-95"
                        >
                          <X className="w-3 h-3" />
                          Dismiss
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-900/50 border border-slate-800/80 text-[9px] tracking-wider uppercase font-bold">
                        {item.status === 'APPROVED' ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approved
                          </span>
                        ) : (
                          <span className="text-slate-500 flex items-center gap-1">
                            <X className="w-3.5 h-3.5" />
                            Dismissed
                          </span>
                        )}
                      </div>
                    )}

                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </section>

      </main>

      {/* Info Footnote Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 px-6 py-3 flex flex-col md:flex-row justify-between items-center gap-2 text-[10px] text-slate-500">
        <p>© 2026 Veritrail Inc. Governed sandbox environment. In-memory storage session.</p>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Lock className="w-3 h-3 text-indigo-500" />
            <span>Human Approval Required</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
