import { delay, http, HttpResponse, type RequestHandler } from 'msw';
import type { LoginRequest, Settings, Verdict } from '@/shared/types/domain';
import { db } from './db';

const MIN_DELAY_MS = 300;
const MAX_DELAY_MS = 900;

function randomDelay(): number {
  return MIN_DELAY_MS + Math.round(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS));
}

function errorResponse(status: number, message: string) {
  return HttpResponse.json({ message }, { status });
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization');
  return header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
}

function currentUser(request: Request) {
  return db.findUserByToken(bearerToken(request));
}

/**
 * Runs first for every API call: adds network latency, supports forced errors
 * through the `x-mock-fail: 1` header and rejects calls without a valid token.
 * Returning nothing passes the request on to the next matching handler.
 */
const commonBehaviour = http.all('/api/*', async ({ request }) => {
  // Latency is skipped in unit tests to keep them fast.
  if (import.meta.env.MODE !== 'test') await delay(randomDelay());

  if (request.headers.get('x-mock-fail') === '1') {
    return errorResponse(500, 'Simulated server error (x-mock-fail header)');
  }

  const isLogin = new URL(request.url).pathname === '/api/auth/login';
  if (!isLogin && !currentUser(request)) {
    return errorResponse(401, 'Not authenticated');
  }
  return undefined;
});

export const handlers: RequestHandler[] = [
  commonBehaviour,

  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json().catch(() => null)) as Partial<LoginRequest> | null;
    if (!body?.email || !body.password) return errorResponse(400, 'Email and password are required');

    const user = db.findUserByCredentials(body.email, body.password);
    if (!user) return errorResponse(401, 'Invalid email or password');
    return HttpResponse.json({ token: db.tokenFor(user), user });
  }),

  http.get('/api/auth/me', ({ request }) => HttpResponse.json(currentUser(request))),

  http.get('/api/stats', ({ request }) => {
    if (new URL(request.url).searchParams.get('fail') === '1') {
      return errorResponse(500, 'Simulated failure of the statistics service');
    }
    return HttpResponse.json(db.stats());
  }),

  http.get('/api/samples', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const verdict = params.get('verdict');
    const page = Math.max(1, Number(params.get('page')) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.get('pageSize')) || 10));
    return HttpResponse.json(
      db.listSamples({
        verdict: verdict === 'malware' || verdict === 'benign' ? (verdict as Verdict) : '',
        family: params.get('family') ?? '',
        q: params.get('q') ?? '',
        page,
        pageSize,
      }),
    );
  }),

  http.get('/api/samples/:sha256', ({ params }) => {
    const sample = db.findSample(String(params.sha256));
    return sample ? HttpResponse.json(sample) : errorResponse(404, 'Sample not found');
  }),

  http.get('/api/samples/:sha256/graph', ({ params }) => {
    const graph = db.findGraph(String(params.sha256));
    return graph ? HttpResponse.json(graph) : errorResponse(404, 'No call graph for this sample');
  }),

  http.get('/api/samples/:sha256/importance', ({ params }) => {
    const sha256 = String(params.sha256);
    if (!db.findSample(sha256)) return errorResponse(404, 'Sample not found');
    return HttpResponse.json(db.importanceFor(sha256));
  }),

  http.get('/api/jobs', () => HttpResponse.json(db.listJobs())),

  http.post('/api/jobs', async ({ request }) => {
    const body = (await request.json().catch(() => null)) as { sha256?: unknown } | null;
    const sha256 = typeof body?.sha256 === 'string' ? body.sha256.trim() : '';
    if (!/^[a-f0-9]{64}$/i.test(sha256)) return errorResponse(400, 'sha256 must be 64 hex characters');
    return HttpResponse.json(db.createJob(sha256), { status: 201 });
  }),

  // Must be registered before /api/jobs/:id, otherwise "history" is read as a job id.
  http.get('/api/jobs/history', () => HttpResponse.json(db.jobHistory())),

  http.get('/api/jobs/:id', ({ params }) => {
    const job = db.findJob(String(params.id));
    return job ? HttpResponse.json(job) : errorResponse(404, 'Job not found');
  }),

  http.get('/api/settings', () => HttpResponse.json(db.getSettings())),

  http.put('/api/settings', async ({ request }) => {
    if (currentUser(request)?.role !== 'admin') {
      return errorResponse(403, 'Only administrators can change settings');
    }
    const body = (await request.json().catch(() => null)) as Partial<Settings> | null;
    const threshold = Number(body?.confidenceThreshold);
    const interval = Number(body?.pollingIntervalMs);
    if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
      return errorResponse(400, 'confidenceThreshold must be between 0 and 1');
    }
    if (!Number.isInteger(interval) || interval < 500 || interval > 10_000) {
      return errorResponse(400, 'pollingIntervalMs must be an integer between 500 and 10000');
    }
    return HttpResponse.json(
      db.updateSettings({
        confidenceThreshold: threshold,
        pollingIntervalMs: interval,
        notificationsEnabled: Boolean(body?.notificationsEnabled),
      }),
    );
  }),
];
