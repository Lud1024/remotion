/** Executes the project's own deterministic TypeScript modules from Node tools (relative imports only). */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const cache = new Map();

export function loadTs(filename) {
  const full = path.resolve(filename);
  if (cache.has(full)) return cache.get(full).exports;
  if (full.endsWith('.json')) return JSON.parse(fs.readFileSync(full, 'utf8'));
  const code = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    fileName: full,
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX},
  }).outputText;
  const module = {exports: {}};
  cache.set(full, module);
  const localRequire = (specifier) => {
    if (!specifier.startsWith('.')) return require(specifier);
    const base = path.resolve(path.dirname(full), specifier);
    const resolved = [base, base + '.ts', base + '.tsx', base + '.json', base.replace(/\.js$/, '.ts')].find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
    if (!resolved) throw new Error(`Missing local source ${specifier} from ${full}`);
    return loadTs(resolved);
  };
  new Function('require', 'module', 'exports', code)(localRequire, module, module.exports);
  return module.exports;
}
