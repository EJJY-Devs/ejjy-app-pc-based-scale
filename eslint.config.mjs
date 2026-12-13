import js from '@eslint/js';
import prettier from 'eslint-plugin-prettier/recommended';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The rules of the old .eslintrc, for ESLint 9
export default tseslint.config(
	{ ignores: ['build', 'dist', 'node_modules', 'public', '*.js', '*.mjs', '*.mts'] },
	{
		files: ['src/**/*.{ts,tsx}'],
		extends: [js.configs.recommended, ...tseslint.configs.recommended, react.configs.flat.recommended, prettier],
		languageOptions: { globals: globals.browser },
		plugins: { 'react-hooks': reactHooks },
		settings: { react: { version: 'detect' } },
		rules: {
			camelcase: 'off',
			'consistent-return': 'off',
			'no-param-reassign': 'off',
			'no-use-before-define': 'off',
			'no-console': 'off',
			'dot-notation': 'off',
			'no-unused-expressions': 'off',
			'react/jsx-sort-props': ['warn', { callbacksLast: true, ignoreCase: true, reservedFirst: true, shorthandLast: true }],
			'react-hooks/rules-of-hooks': 'error',
			'react/no-array-index-key': 'off',
			'react/prop-types': 'off',
			'react/react-in-jsx-scope': 'off',
			'react/require-default-props': 'off',
			'@typescript-eslint/explicit-function-return-type': 'off',
			'@typescript-eslint/no-explicit-any': 'off',
			'@typescript-eslint/explicit-module-boundary-types': 'off',
			'@typescript-eslint/no-use-before-define': 'off',
			'@typescript-eslint/no-unused-expressions': 'off',
		},
	},
);
