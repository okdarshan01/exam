/* Runs candidate Python in a dedicated worker, never on the UI thread. */
const BASE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
let py, activeId = null, outputSize = 0, outputLines = 0;
const OUTPUT_LIMIT = 12000;
function emit(text, stream = 'stdout') {
  if (activeId === null || outputSize >= OUTPUT_LIMIT || outputLines >= 300) return;
  text = String(text) + '\n';
  const clipped = text.slice(0, OUTPUT_LIMIT - outputSize);
  outputSize += clipped.length; outputLines++;
  postMessage({type: 'output', id: activeId, text: clipped, stream});
  if (outputSize >= OUTPUT_LIMIT || outputLines >= 300) {
    postMessage({type: 'output', id: activeId, text: '\n[Output limit reached]\n', stream: 'stderr'});
  }
}
async function initialize() {
    try {
        postMessage({
            type: 'progress',
            message: 'Initializing Python runtime...'
        });

        importScripts(BASE + 'pyodide.js');

        py = await loadPyodide({
            indexURL: BASE
        });

        postMessage({
            type: 'progress',
            message: 'Loading NumPy...'
        });

        await py.loadPackage('numpy');

        postMessage({
            type: 'progress',
            message: 'Loading Pandas...'
        });

        await py.loadPackage('pandas');

        // Verify that both libraries work
        py.runPython(`
import numpy as np
import pandas as pd
        `);

        py.setStdout({
            batched: text => emit(text)
        });

        py.setStderr({
            batched: text => emit(text, 'stderr')
        });

        py.setStdin({
            stdin: () => undefined
        });

        postMessage({
            type: 'ready'
        });

    } catch (error) {
        postMessage({
            type: 'init-error',
            error: String(error)
        });
    }
}
self.onmessage = async ({data}) => {
  if (data.type !== 'run' || !py || activeId !== null) return;
  activeId = data.id; outputSize = 0; outputLines = 0;
  let globals, result, builtins;
  try {
    // Fresh variables on every run: no state leaks between questions or attempts.
    builtins = py.pyimport('builtins');
    globals = builtins.dict();
    globals.set('__name__', '__main__');
    result = await py.runPythonAsync(data.code, {globals});
    // Jupyter-like display of the final expression, including arrays/DataFrames.
    if (result !== undefined && result !== null) emit(typeof result === 'string' ? JSON.stringify(result) : String(result));
    postMessage({type: 'done', id: activeId, ok: true});
  } catch (error) {
    emit(String(error), 'stderr');
    postMessage({type: 'done', id: activeId, ok: false});
  } finally {
    if (result && typeof result.destroy === 'function') result.destroy();
    globals?.destroy(); builtins?.destroy(); activeId = null;
  }
};
initialize();
