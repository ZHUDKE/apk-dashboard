export type Verdict = 'malware' | 'benign';
export type JobStatus = 'queued' | 'processing' | 'done' | 'failed';
export type Role = 'analyst' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type SampleSource = 'Droidware2026' | 'AndroZoo' | 'vx-underground';

export interface Sample {
  sha256: string;
  packageName: string;
  firstSeen: string; // ISO date
  sizeKb: number;
  verdict: Verdict;
  family: string | null; // null for benign samples
  confidence: number; // 0..1
  source: SampleSource;
  hasGraph: boolean;
}

export interface AnalysisJob {
  id: string;
  sha256: string;
  status: JobStatus;
  createdAt: string;
  finishedAt: string | null;
  progress: number; // 0..100
  result: Pick<Sample, 'verdict' | 'family' | 'confidence'> | null;
  error: string | null;
}

export type CallGraphNodeKind = 'app' | 'framework' | 'sensitive_api';

export interface CallGraph {
  sha256: string;
  nodes: { id: string; label: string; kind: CallGraphNodeKind }[];
  edges: { source: string; target: string }[];
}

export interface FeatureImportance {
  feature: string;
  importance: number;
}

export interface DashboardStats {
  total: number;
  malware: number;
  benign: number;
  byFamily: { family: string; count: number }[];
  byMonth: { month: string; malware: number; benign: number }[];
}

export interface Alert {
  id: string;
  type: 'info' | 'success' | 'error';
  message: string;
  createdAt: string;
  read: boolean;
}

/* Types below are not in the original task list. They describe REST payloads the UI needs. */

export interface Settings {
  confidenceThreshold: number; // 0..1
  pollingIntervalMs: number;
  notificationsEnabled: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SamplesQuery {
  verdict?: Verdict | '';
  family?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}
