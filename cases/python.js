const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';

/** Загружает Python в браузер, кладёт рядом файл проекта и возвращает результат code. */
export async function runPython(file, code, packages = []) {
  const { loadPyodide } = await import(PYODIDE + 'pyodide.mjs');
  const py = await loadPyodide({ indexURL: PYODIDE });
  await py.loadPackage(packages);
  const source = await fetch(file);
  if (!source.ok) throw new Error(`${file}: ${source.status}`);
  py.FS.writeFile(file.split('/').pop(), await source.text());
  return py.runPython(code);
}

/** Запускает load и пишет о ходе в status. При сбое оставляет кнопку повтора. */
export async function boot(status, load) {
  for (;;) {
    status.textContent = 'Запускаю Python в браузере, это несколько секунд…';
    try {
      const result = await load();
      status.textContent = '';
      return result;
    } catch (error) {
      console.warn(error);
      const again = Object.assign(document.createElement('button'), { type: 'button', className: 'again', textContent: 'Повторить' });
      status.replaceChildren('Python не загрузился. Проверьте интернет. ', again);
      await new Promise(done => { again.onclick = done; });
    }
  }
}
