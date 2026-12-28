// @ts-check
import eslint from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const betweenFeatures =
  'A feature does not import from another one. What two of them need goes to shared/, or to dating/ when it is about dating.';

/** @returns {import('eslint').Linter.RulesRecord} */
function noImport(regex, message) {
  return { 'no-restricted-imports': ['error', { patterns: [{ regex, message }, noMatDialog] }] };
}

const noMatDialog = {
  regex: '^@angular/material/dialog$',
  importNames: ['MatDialog'],
  message: 'Open it with Dialogs from shared/dialog/, which never loses the result.',
};

export default defineConfig([
  globalIgnores(['dist', '.angular', 'test-results', 'playwright-report']),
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
    rules: noImport('^(\\.\\./)+(?!\\.\\./|api/|core/|dating/|layout/|shared/)', betweenFeatures),
  },
  {
    files: ['src/app/{api,core,dating,layout,shared}/**/*.ts'],
    rules: noImport(
      '/features/',
      'Nothing depends on a feature, except the routes in app.routes.ts.',
    ),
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
