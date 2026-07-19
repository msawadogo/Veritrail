export interface ToolCall {
  name: string;
  args: any;
}

export interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  worker?: string; // e.g. Accounting, SOX, Internal Audit, Financial Close, Risk, Orchestrator
  toolCalls?: ToolCall[];
}

export interface QueueItem {
  id: string;
  type: 'finding' | 'rating' | 'remediation';
  status: 'PENDING_REVIEW' | 'APPROVED' | 'DISMISSED';
  title: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  evidence?: string;
  sourceRef?: string;
  action?: string;
  owner?: string;
  dueDate?: string;
  findingId?: string;
  level?: string;
  rationale?: string;
}

export interface CloseChecklistItem {
  id: string;
  task: string;
  owner: string;
  status: 'Complete' | 'Late' | 'Missing Sign-off';
  period: string;
}

export interface BankRecInfo {
  bookBalance: number;
  bankBalance: number;
  unexplainedDifference: number;
  outstandingChecks: Array<{ id: string; amount: number; date: string }>;
}

export interface UserAccessItem {
  username: string;
  roles: string[];
  hasConflict: boolean;
  conflictDetails?: string;
}

export interface MemoryControl {
  code: string;
  name: string;
  owner: string;
  status: 'active' | 'failing' | 'open_issue';
  description?: string;
}

export interface MemoryRisk {
  code: string;
  name: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  linkedControl?: string;
}

export interface MemoryFinding {
  code: string;
  name: string;
  status: 'resolved' | 'open';
}
