import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/.angular/**',
      '**/node_modules/**',
      'apps/web/src/**/*.ts',
      'database/migrations/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Tools gọi dịch vụ nghiệp vụ, không gọi Prisma trực tiếp (docs/dac-ta-agent.md mục 1).
    files: ['apps/api/src/ai-agent/tools/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [{ name: '@prisma/client', message: 'Tools must call domain services, not Prisma directly.' }], patterns: [{ group: ['**/lib/prisma.js', '**/lib/prisma'], message: 'Tools must call domain services, not Prisma directly.' }] },
      ],
    },
  },
);
