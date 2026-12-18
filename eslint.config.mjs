import js from "@eslint/js";
import globals from "globals";
export default [
  {ignores:["dist/**","node_modules/**"]},
  {files:["src/**/*.{js,jsx,mjs}","tests/**/*.mjs"],...js.configs.recommended,
    languageOptions:{ecmaVersion:"latest",sourceType:"module",globals:{...globals.browser,...globals.node},parserOptions:{ecmaFeatures:{jsx:true}}},
    rules:{...js.configs.recommended.rules,"no-unused-vars":"off"}
  }
];
