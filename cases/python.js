const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

/** Загружает Python в браузер, кладёт рядом файл проекта и возвращает результат code. */
export async function runPython(file, code, packages = []) {
  const { loadPyodide } = await import(PYODIDE + 'pyodide.mjs');
  const py = await loadPyodide({ indexURL: PYODIDE });
  await py.loadPackage(packages);
  const source = await fetch(file);
  if (!source.ok) throw new Error(`${file}: ${source.status}`);
  py.FS.writeFile(file, await source.text());
  return py.runPython(code);
}
