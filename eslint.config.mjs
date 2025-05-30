// @ts-check

import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";

export default tseslint.config(
	eslint.configs.recommended,
	tseslint.configs.recommended,
	tseslint.configs.stylistic,
	eslintPluginPrettierRecommended,
	{
		rules: {
			"prettier/prettier": [
				"error",
				{
					bracketSpacing: true,
					endOfLine: "lf",
					printWidth: 100,
					tabWidth: 2,
					trailingComma: "es5",
					semi: true,
					singleQuote: false,
					useTabs: true,
				},
			],
		},
	}
);
