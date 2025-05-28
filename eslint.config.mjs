// @ts-check

import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";

export default tseslint.config(
	eslint.configs.recommended,
	tseslint.configs.strictTypeChecked,
	tseslint.configs.stylisticTypeChecked,
	eslintPluginPrettierRecommended,
	{
		rules: {
			"prettier/prettier": [
				"error",
				{
					bracketSpacing: true,
					endOfLine: "lf",
					printWidth: 100,
					tabWidth: 4,
					trailingComma: "es5",
					semi: true,
					singleQuote: false,
					useTabs: true,
				},
			],
		},
	}
);
