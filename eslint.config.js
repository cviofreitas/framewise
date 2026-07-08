import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  // Don't lint build output or dependencies.
  { ignores: ["dist/", "coverage/", "node_modules/"] },

  // Base recommended rules for JS and TypeScript.
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Turn off ESLint rules that would conflict with Prettier's formatting.
  prettier,

  {
    rules: {
      // TypeScript already checks for undefined identifiers, and it knows
      // about both DOM and Node globals from our tsconfig.
      "no-undef": "off",
    },
  },
);
