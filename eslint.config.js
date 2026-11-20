import js from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import svelte from 'eslint-plugin-svelte';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import ts from 'typescript-eslint';

const source = ['**/*.{ts,tsx,svelte,vue}'];
const baseline = {
  eqeqeq: 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
};

export default defineConfig(
  globalIgnores([
    '**/dist/**',
    '**/build/**',
    '**/.svelte-kit/**',
    '**/.angular/**',
    '**/.react-router/**',
  ]),
  {
    files: source,
    extends: [js.configs.recommended, ts.configs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['DotnetSpa.AngularClient/src/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['DotnetSpa.AngularClient/src/app/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  {
    files: ['DotnetSpa.ReactClient/app/**/*.tsx'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ['DotnetSpa.SvelteClient/src/**/*.svelte'],
    extends: [svelte.configs.recommended],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  {
    files: ['DotnetSpa.Vue3Client/src/**/*.vue'],
    extends: [vue.configs['flat/recommended']],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: { 'vue/multi-word-component-names': 'off' },
  },
  { files: source, rules: baseline },
  prettier,
);
