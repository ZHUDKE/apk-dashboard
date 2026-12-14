import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Architecture zones. Dependencies may only point downwards:
 *   app + pages -> features -> shared
 * mocks is a standalone fake backend that may only use shared types.
 */
const elements = [
  { type: 'app', pattern: 'src/app' },
  { type: 'pages', pattern: 'src/pages' },
  { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
  { type: 'shared', pattern: 'src/shared' },
  { type: 'mocks', pattern: 'src/mocks' },
];

/** A feature may be entered from outside only through its public index.ts. */
const featurePublicApi = { element: { type: 'feature', fileInternalPath: 'index.ts' } };
const shared = { element: { type: 'shared' } };

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'public/mockServiceWorker.js'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.app.json' },
      },
      'boundaries/elements': elements,
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message:
            'Architecture violation: {{ from.element.types.[0] }} must not import this {{ to.element.types.[0] }} file. Features are reached only through their index.ts, and layers depend only downwards.',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: [
                { to: { element: { types: ['app', 'pages'] } } },
                { to: featurePublicApi },
                { to: shared },
              ],
            },
            {
              from: { element: { type: 'pages' } },
              allow: [{ to: featurePublicApi }, { to: shared }],
            },
            {
              from: { element: { type: 'feature' } },
              allow: [
                { to: shared },
                {
                  to: {
                    element: {
                      type: 'feature',
                      captured: { feature: '{{ from.element.captured.feature }}' },
                    },
                  },
                },
              ],
            },
            {
              from: { element: { type: 'shared' } },
              allow: [{ to: shared }],
            },
            {
              from: { element: { type: 'mocks' } },
              allow: [{ to: { element: { type: 'mocks' } } }, { to: shared }],
            },
          ],
        },
      ],
    },
  },
  {
    // Presenters receive everything through props. They must not touch Redux or the data layer.
    files: ['src/features/*/ui/**/*.{ts,tsx}', 'src/shared/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react-redux', '@reduxjs/toolkit', '@reduxjs/toolkit/*'],
              message: 'Presenter components in ui/ must not import Redux. Use a container instead.',
            },
            {
              group: ['../api/*', '../model/*', '../containers/*', '../hooks/*', '@/shared/api/*', '@/shared/hooks/useApp*'],
              message: 'Presenter components in ui/ must stay pure and receive data through props.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts', 'vite.config.ts', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/**/*.test.{ts,tsx}', 'src/test/**/*.{ts,tsx}'],
    rules: { 'boundaries/dependencies': 'off' },
  },
);
