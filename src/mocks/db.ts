/**
 * Fake backend state. Samples and graphs are static fixtures. Jobs and settings
 * are kept in memory and mirrored to localStorage, so they survive a page reload
 * like they would on a real server.
 */
import type {
  AnalysisJob,
  CallGraph,
  DashboardStats,
  FeatureImportance,
  Paginated,
  Sample,
  SamplesQuery,
  Settings,
  User,
} from '@/shared/types/domain';
import importanceJson from './data/importance.json';
import samplesJson from './data/samples.json';

const graphModules = import.meta.glob<CallGraph>('./data/graphs/*.json', { eager: true, import: 'default' });

export const MOCK_PASSWORD = 'demo';
const QUEUED_MS = 1500;
const FAILURE_RATE = 0.1;

const FAILURE_REASONS = [
  'Decompilation failed: malformed classes.dex',
  'Call graph extraction timed out',
  'APK signature block is corrupted',
];

interface StoredJob extends AnalysisJob {
  durationMs: number;
  willFail: boolean;
}

const users: User[] = [
  { id: 'u-analyst', name: 'Aru Analyst', email: 'analyst@aitu.kz', role: 'analyst' },
  { id: 'u-admin', name: 'Dana Admin', email: 'admin@aitu.kz', role: 'admin' },
];

const samples: Sample[] = samplesJson as Sample[];
const baseImportance: FeatureImportance[] = importanceJson;
const graphs = new Map<string, CallGraph>(Object.values(graphModules).map((graph) => [graph.sha256, graph]));

const STORAGE_KEY = 'apk-dashboard.mock-server';
const DEFAULT_SETTINGS: Settings = {
  confidenceThreshold: 0.7,
  pollingIntervalMs: 1000,
  notificationsEnabled: true,
};

interface PersistedState {
  settings: Settings;
  jobs: StoredJob[];
  jobCounter: number;
}

function loadPersisted(): PersistedState | null {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

function persist(): void {
  try {
    const state: PersistedState = { settings, jobs, jobCounter };
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Persistence is a convenience. The mock server still works in memory.
  }
}

const persisted = loadPersisted();
let settings: Settings = persisted?.settings ?? DEFAULT_SETTINGS;
let jobs: StoredJob[] = persisted?.jobs ?? [];
let jobCounter = persisted?.jobCounter ?? 0;
let archive: AnalysisJob[] = createArchive();

function createArchive(): AnalysisJob[] {
  // A few finished jobs from "earlier sessions" so the history block is never empty.
  const now = Date.now();
  return samples.slice(0, 6).map((sample, index) => {
    const createdAt = new Date(now - (index + 1) * 3_600_000 * 7).toISOString();
    const failed = index === 3;
    return {
      id: `job-h${index + 1}`,
      sha256: sample.sha256,
      status: failed ? 'failed' : 'done',
      createdAt,
      finishedAt: new Date(Date.parse(createdAt) + 9_500).toISOString(),
      progress: 100,
      result: failed ? null : { verdict: sample.verdict, family: sample.family, confidence: sample.confidence },
      error: failed ? FAILURE_REASONS[0]! : null,
    };
  });
}

/** Small deterministic hash so the same sample always gets the same derived values. */
function hashToUnit(text: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

function toPublicJob(job: StoredJob): AnalysisJob {
  const { id, sha256, status, createdAt, finishedAt, progress, result, error } = job;
  return { id, sha256, status, createdAt, finishedAt, progress, result, error };
}

/** Moves a job forward according to the time that has passed since it was created. */
function advance(job: StoredJob, now: number): StoredJob {
  if (job.status === 'done' || job.status === 'failed') return job;
  const elapsed = now - Date.parse(job.createdAt);

  if (elapsed < QUEUED_MS) return { ...job, status: 'queued', progress: 0 };

  if (elapsed < job.durationMs) {
    const progress = Math.min(99, Math.round(((elapsed - QUEUED_MS) / (job.durationMs - QUEUED_MS)) * 100));
    return { ...job, status: 'processing', progress };
  }

  const finishedAt = new Date(Date.parse(job.createdAt) + job.durationMs).toISOString();
  if (job.willFail) {
    return {
      ...job,
      status: 'failed',
      progress: 100,
      finishedAt,
      error: FAILURE_REASONS[Math.floor(hashToUnit(job.id, 7) * FAILURE_REASONS.length)]!,
    };
  }

  const known = samples.find((s) => s.sha256 === job.sha256);
  const malware = known ? known.verdict === 'malware' : hashToUnit(job.sha256, 3) < 0.6;
  const families = [...new Set(samples.map((s) => s.family).filter((f): f is string => f !== null))];
  return {
    ...job,
    status: 'done',
    progress: 100,
    finishedAt,
    result: known
      ? { verdict: known.verdict, family: known.family, confidence: known.confidence }
      : {
          verdict: malware ? 'malware' : 'benign',
          family: malware ? families[Math.floor(hashToUnit(job.sha256, 5) * families.length)]! : null,
          confidence: Math.round((0.55 + hashToUnit(job.sha256, 11) * 0.44) * 1000) / 1000,
        },
  };
}

function refreshJobs(): void {
  const now = Date.now();
  jobs = jobs.map((job) => advance(job, now));
}

export const db = {
  findUserByCredentials(email: string, password: string): User | undefined {
    if (password !== MOCK_PASSWORD) return undefined;
    return users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  },

  tokenFor(user: User): string {
    return `mock-token-${user.id}`;
  },

  findUserByToken(token: string | null): User | undefined {
    if (!token) return undefined;
    return users.find((u) => `mock-token-${u.id}` === token);
  },

  stats(): DashboardStats {
    const malware = samples.filter((s) => s.verdict === 'malware');
    const familyCounts = new Map<string, number>();
    malware.forEach((s) => familyCounts.set(s.family!, (familyCounts.get(s.family!) ?? 0) + 1));

    const months = new Map<string, { malware: number; benign: number }>();
    samples.forEach((s) => {
      const month = s.firstSeen.slice(0, 7);
      const bucket = months.get(month) ?? { malware: 0, benign: 0 };
      bucket[s.verdict] += 1;
      months.set(month, bucket);
    });

    return {
      total: samples.length,
      malware: malware.length,
      benign: samples.length - malware.length,
      byFamily: [...familyCounts.entries()]
        .map(([family, count]) => ({ family, count }))
        .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family)),
      byMonth: [...months.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, counts]) => ({ month, ...counts })),
    };
  },

  listSamples(query: Required<SamplesQuery>): Paginated<Sample> {
    const q = query.q.trim().toLowerCase();
    const filtered = samples.filter(
      (s) =>
        (!query.verdict || s.verdict === query.verdict) &&
        (!query.family || s.family === query.family) &&
        (!q || s.sha256.includes(q) || s.packageName.toLowerCase().includes(q)),
    );
    const start = (query.page - 1) * query.pageSize;
    return {
      items: filtered.slice(start, start + query.pageSize),
      total: filtered.length,
      page: query.page,
      pageSize: query.pageSize,
    };
  },

  findSample(sha256: string): Sample | undefined {
    return samples.find((s) => s.sha256 === sha256.toLowerCase());
  },

  findGraph(sha256: string): CallGraph | undefined {
    return graphs.get(sha256.toLowerCase());
  },

  importanceFor(sha256: string): FeatureImportance[] {
    // Perturb the global ranking per sample so different samples show different explanations.
    return baseImportance
      .map(({ feature, importance }, index) => ({
        feature,
        importance: Math.round(importance * (0.6 + hashToUnit(sha256, index) * 0.8) * 1000) / 1000,
      }))
      .sort((a, b) => b.importance - a.importance);
  },

  listJobs(): AnalysisJob[] {
    refreshJobs();
    return [...jobs].reverse().map(toPublicJob);
  },

  findJob(id: string): AnalysisJob | undefined {
    refreshJobs();
    const active = jobs.find((j) => j.id === id);
    return active ? toPublicJob(active) : archive.find((j) => j.id === id);
  },

  createJob(sha256: string): AnalysisJob {
    jobCounter += 1;
    const job: StoredJob = {
      id: `job-${Date.now().toString(36)}-${jobCounter}`,
      sha256: sha256.toLowerCase(),
      status: 'queued',
      createdAt: new Date().toISOString(),
      finishedAt: null,
      progress: 0,
      result: null,
      error: null,
      durationMs: 8000 + Math.round(Math.random() * 4000),
      willFail: Math.random() < FAILURE_RATE,
    };
    jobs.push(job);
    persist();
    return toPublicJob(job);
  },

  jobHistory(): AnalysisJob[] {
    refreshJobs();
    const finished = jobs.filter((j) => j.status === 'done' || j.status === 'failed').map(toPublicJob);
    return [...finished, ...archive].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getSettings(): Settings {
    return settings;
  },

  updateSettings(next: Settings): Settings {
    settings = next;
    persist();
    return settings;
  },

  /** Used by tests to start from a clean state. */
  reset(): void {
    jobs = [];
    archive = createArchive();
    jobCounter = 0;
    settings = DEFAULT_SETTINGS;
    try {
      globalThis.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clean up.
    }
  },
};
