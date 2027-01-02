import js from '@eslint/js';
import react from 'eslint-plugin-react';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Une seule configuration pour tout le dépôt : `npm run lint`.
 *
 * Elle cherche des erreurs, pas des goûts : la mise en forme n'est pas
 * contrôlée. Les plafonds disent quand découper ; on ne les relève pas. Les
 * frontières entre dossiers sont contrôlées par dependency-cruiser
 * (`npm run architecture`).
 */
const shared = {
  'no-unused-vars': ['error', { args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'no-duplicate-imports': 'error',
};

const code = { skipBlankLines: true, skipComments: true };
const limits = {
  'max-lines': ['error', { max: 300, ...code }],
  'max-lines-per-function': ['error', { max: 155, ...code }],
  'max-depth': ['error', 4],
  complexity: ['error', 32],
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/', '**/dist/', '**/.angular/', 'mobile/app/www/', 'mobile/app/android/', 'mobile/designs/',
      'backups/', 'storage*/', 'public/', 'data/', 'logs/',
    ],
  },
  js.configs.recommended,
  { rules: shared },
  { files: ['server/src/**/*.js', 'client/src/**/*.{js,jsx}', 'backoffice/*/src/**/*.ts', 'scripts/**/*.mjs', 'mobile/app/src/**/*.js'], rules: limits },
  {
    files: ['server/**/*.js', 'scripts/**/*.{js,mjs}', 'mobile/tools/**/*.mjs', 'mobile/*.mjs', 'mobile/app/tools/**/*.mjs', 'e2e/**/*.mjs', '*.js', '**/*.config.js', 'client/src/templates/*.mjs', 'client/test/**/*.js', 'backoffice/front/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  // Ces outils exécutent du code dans la page qu'ils mesurent.
  // Un parcours fait exécuter des fonctions dans la page qu'il pilote.
  { files: ['mobile/tools/**/*.mjs', 'e2e/**/*.mjs', 'scripts/vitrine/**/*.mjs'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  // Les sources du téléphone : des modules, assemblés dans mobile/app/www.
  { files: ['mobile/app/src/**/*.js'], languageOptions: { globals: { ...globals.browser, KB: 'readonly', KIBOTOS: 'readonly' } } },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  {
    files: ['client/src/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': hooks },
    languageOptions: { globals: { ...globals.browser, __KIBOTOS_VERSION__: 'readonly' }, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'react/jsx-uses-vars': 'error',
      'react/jsx-key': 'error',
      // `noopener` suffit ; le site de Cephalo Sophie peut savoir d'où vient le visiteur.
      'react/jsx-no-target-blank': ['error', { allowReferrer: true }],
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['backoffice/**/*.ts'],
    extends: [tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-duplicate-imports': 'off',
    },
  },
);
