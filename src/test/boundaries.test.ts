// @vitest-environment node
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

/**
 * Runs the real ESLint config against small virtual files placed in the
 * project tree. This proves the architecture rules are enforced, not only documented.
 */
async function lint(filePath: string, code: string) {
  const eslint = new ESLint();
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => m.ruleId);
}

describe('architecture boundaries', () => {
  it('rejects a feature importing another feature', async () => {
    const rules = await lint('src/features/jobs/model/bad.ts', "export { alertAdded } from '@/features/alerts';\n");
    expect(rules).toContain('boundaries/dependencies');
  });

  it('rejects a page importing feature internals instead of index.ts', async () => {
    const rules = await lint(
      'src/pages/BadPage.ts',
      "export { alertsReducer } from '@/features/alerts/model/alertsSlice';\n",
    );
    expect(rules).toContain('boundaries/dependencies');
  });

  it('rejects shared importing a feature', async () => {
    const rules = await lint('src/shared/lib/bad.ts', "export { useAuth } from '@/features/auth';\n");
    expect(rules).toContain('boundaries/dependencies');
  });

  it('rejects Redux in a presenter component', async () => {
    const rules = await lint('src/features/jobs/ui/Bad.tsx', "export { useSelector } from 'react-redux';\n");
    expect(rules).toContain('no-restricted-imports');
  });

  it('allows a page to use a feature public API and shared code', async () => {
    const rules = await lint(
      'src/pages/GoodPage.ts',
      "export { JobsContainer } from '@/features/jobs';\nexport { Button } from '@/shared/ui';\n",
    );
    expect(rules).toEqual([]);
  });
});
