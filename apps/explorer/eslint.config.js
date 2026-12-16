import react from "eslint-plugin-react-x";
import hooks from "eslint-plugin-react-hooks";
import ts from "typescript-eslint";

export default [
  { ignores: ["dist/**", "test-results/**", "playwright-report/**"] },
  {
    files: ["src/**/*.{ts,tsx}", "plugins/**/*.ts", "browser/**/*.ts", "*.config.ts"],
    languageOptions: { parser: ts.parser },
    plugins: { "@typescript-eslint": ts.plugin, "react-x": react, "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/refs": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-x/no-missing-key": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": "error",
      "no-unreachable": "error",
      "no-constant-binary-expression": "error",
    },
  },
];
