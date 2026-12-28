// @ts-check
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const betweenFeatures =
  'A feature does not import from another one. What two of them need goes to shared/, or to dating/ when it is about dating.';

const fromFeature = {
  regex: '/features/',
  message: 'Nothing depends on a feature, except the routes in app.routes.ts.',
};
const fromServer = {
  regex: 'api/(generated|server)',
  message:
    'Use the abstract class of the area, which also has demo data and converts dates and pages.',
};

const noMatDialog = {
  regex: '^@angular/material/dialog$',
  importNames: ['MatDialog'],
  message: 'Open it with Dialogs from shared/dialog/, which never loses the result.',
};

/** @returns {import('eslint').Linter.RulesRecord} */
function noImport(...patterns) {
  return { 'no-restricted-imports': ['error', { patterns: [...patterns, noMatDialog] }] };
}

export default defineConfig([
  globalIgnores(['dist', '.angular', 'test-results', 'playwright-report', 'src/app/api/generated']),
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/prefer-signals': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      eqeqeq: 'error',
      'no-console': 'error',
    },
  },
  // Features do not know each other, so that each can be built, changed or removed alone.
  {
    files: ['src/app/features/**/*.ts'],
    rules: noImport(
      {
        regex: '^(\\.\\./)+(?!\\.\\./|api/|core/|dating/|layout/|shared/)',
        message: betweenFeatures,
      },
      fromServer,
    ),
  },
  {
    files: ['src/app/api/**/*.ts'],
    rules: noImport(fromFeature),
  },
  {
    files: ['src/app/{core,dating,layout,shared}/**/*.ts'],
    rules: noImport(fromFeature, fromServer),
  },
  { files: ['src/app/shared/dialog/dialogs.ts'], rules: { 'no-restricted-imports': 'off' } },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
    },
  },
]);
