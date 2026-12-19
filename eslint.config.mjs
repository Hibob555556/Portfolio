import js from '@eslint/js'
import globals from 'globals'
export default [js.configs.recommended,
  {files:['scripts/*.js','_tests/*.mjs','_tools/visual.mjs'],languageOptions:{globals:globals.browser}},
  {files:['**/*.mjs','**/*.cjs'],languageOptions:{globals:globals.node}}]
