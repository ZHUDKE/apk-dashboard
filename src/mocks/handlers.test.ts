import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnalysisJob, DashboardStats, LoginResponse, Paginated, Sample } from '@/shared/types/domain';
import { db } from './db';
import { handlers } from './handlers';

// Handlers use relative paths, which MSW resolves against the jsdom location.
const BASE = `${window.location.origin}/api`;
const server = setupServer(...handlers);

async function login(email = 'admin@aitu.kz'): Promise<string> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'demo' }),
  });
  return ((await res.json()) as LoginResponse).token;
}

describe('mock REST API', () => {
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterAll(() => server.close());
  beforeEach(() => {
    db.reset();
    vi.useRealTimers();
  });

  it('logs in, rejects bad credentials and protects endpoints', async () => {
    const bad = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@aitu.kz', password: 'nope' }),
    });
    expect(bad.status).toBe(401);
    expect((await fetch(`${BASE}/stats`)).status).toBe(401);

    const token = await login();
    const stats = (await (await fetch(`${BASE}/stats`, { headers: { Authorization: `Bearer ${token}` } })).json()) as DashboardStats;
    expect(stats.total).toBe(60);
    expect(stats.malware + stats.benign).toBe(60);
  });

  it('supports forced errors, filters and job history routing', async () => {
    const auth = { Authorization: `Bearer ${await login('analyst@aitu.kz')}` };
    expect((await fetch(`${BASE}/stats?fail=1`, { headers: auth })).status).toBe(500);
    expect((await fetch(`${BASE}/jobs`, { headers: { ...auth, 'x-mock-fail': '1' } })).status).toBe(500);

    const page = (await (await fetch(`${BASE}/samples?verdict=malware&pageSize=5`, { headers: auth })).json()) as Paginated<Sample>;
    expect(page.items).toHaveLength(5);
    expect(page.items.every((s) => s.verdict === 'malware')).toBe(true);

    const history = (await (await fetch(`${BASE}/jobs/history`, { headers: auth })).json()) as AnalysisJob[];
    expect(history.length).toBeGreaterThan(0);

    const put = await fetch(`${BASE}/settings`, { method: 'PUT', headers: auth, body: '{}' });
    expect(put.status).toBe(403);
  });

  it('advances a job over time until it finishes', async () => {
    const auth = { Authorization: `Bearer ${await login()}` };
    const sha256 = 'a'.repeat(64);
    const created = (await (await fetch(`${BASE}/jobs`, { method: 'POST', headers: auth, body: JSON.stringify({ sha256 }) })).json()) as AnalysisJob;
    expect(created.status).toBe('queued');

    const realNow = Date.now();
    const spy = vi.spyOn(Date, 'now').mockReturnValue(realNow + 13_000);
    const later = (await (await fetch(`${BASE}/jobs/${created.id}`, { headers: auth })).json()) as AnalysisJob;
    spy.mockRestore();
    expect(['done', 'failed']).toContain(later.status);
    expect(later.progress).toBe(100);
  });
});
