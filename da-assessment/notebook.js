/* One notebook-style Python cell for each coding question. */
const notebooks = new Map();
let worker = null, runtimeState = 'loading', runtimeMessage = '', initTimer, running = null, runId = 0;
const RUN_LIMIT = 15000, INIT_LIMIT = 120000;
function updateStart() {
  document.getElementById('begin').disabled =
      !document.getElementById('name').value.trim() ||
      runtimeState === 'loading';
}
document.getElementById('name').addEventListener('input', updateStart);

function updateRuntime(status, message) {
  runtimeState = status; runtimeMessage = message;
  const loader = document.getElementById('runtimeLoader');
  const label = document.getElementById('runtimeStatus');
  const retry = document.getElementById('retryRuntime');
  const dots = loader.querySelector('.loading-dots');

  label.textContent = message.replace(/[.…]+$/, '');
  label.dataset.state = status;

  if (status === 'loading') {
    loader.hidden = false;
    dots.hidden = false;
    retry.hidden = true;
  } else if (status === 'ready') {
    loader.hidden = true;
    dots.hidden = true;
    retry.hidden = true;
  } else if (status === 'error') {
    loader.hidden = false;
    dots.hidden = true;
    retry.hidden = false;
  }

  updateStart();
  for (const cell of notebooks.values()) cell.updateControls();
}
function terminateWorker() {
  clearTimeout(initTimer);
  if (worker) worker.terminate();
  worker = null;
}
function preparePython() {
  if (worker) return;

  updateRuntime(
      'loading',
      'Initializing Python environment...'
  );

  try {
    const instance = new Worker(
        './python-worker.js'
    );

    worker = instance;

    initTimer = setTimeout(() => {
      if (worker === instance) {
        failRuntime(
            'Python initialization timed out. Please retry.'
        );
      }
    }, 120000);

    instance.onmessage = ({ data }) => {
      if (worker !== instance) return;

      switch (data.type) {

        case 'progress':
          updateRuntime(
              'loading',
              data.message
          );
          break;

        case 'ready':
          clearTimeout(initTimer);

          updateRuntime(
              'ready',
              '✓ Python, NumPy and Pandas are ready'
          );
          break;

        case 'init-error':
          console.error(
              'Python initialization error:',
              data.error
          );

          failRuntime(
              'Python setup failed: ' + data.error
          );
          break;

        case 'output':
          if (running && data.id === running.id) {
            running.cell.appendOutput(
                data.text,
                data.stream
            );
          }
          break;

        case 'done':
          if (running && data.id === running.id) {
            endRun(
                data.ok ? 'Completed' : 'Python error',
                data.ok ? 'success' : 'error'
            );
          }
          break;
      }
    };

    instance.onerror = (error) => {
      if (worker !== instance) return;

      console.error('Worker error:', error);

      failRuntime(
          'Python worker error: ' +
          (error.message || 'Unable to load runtime')
      );
    };

  } catch (error) {
    failRuntime(
        'Unable to start Python: ' + error.message
    );
  }
}
function failRuntime(message) {
  if (running) { running.cell.appendOutput(message + '\n', 'stderr'); endRun('Runtime error', 'error'); }
  terminateWorker(); updateRuntime('error', message);
}
function endRun(status, kind) {
  if (!running) return;
  const job = running; running = null; clearTimeout(job.timeout);
  job.cell.status.textContent = status; job.cell.status.dataset.state = kind;
  if (!job.cell.outputText) job.cell.appendOutput('(No output)\n', 'stdout');
  job.cell.record = {source: job.source, text: job.cell.outputText, status, count: job.cell.count};
  for (const cell of notebooks.values()) cell.updateControls();
  if (active) collect();
}
function stopPython(reason = 'Stopped by student') {
  if (!running) return;
  running.cell.appendOutput('\n[' + reason + ']\n', 'stderr');
  terminateWorker(); endRun(reason, 'error');
  if (active) preparePython();
}
function closePython() {
  if (running) { running.cell.appendOutput('\n[Assessment ended]\n', 'stderr'); endRun('Interrupted by submission', 'error'); }
  terminateWorker();
}
function runCell(cell) {
  if (!active || running) return;
  if (runtimeState !== 'ready') { if (runtimeState === 'error') preparePython(); return; }
  cell.clearOutput();
  const source = cell.editor.getValue();
  const id = ++runId; cell.count++;
  cell.prompt.textContent = `In [${cell.count}]:`;
  cell.status.textContent = 'Running…'; cell.status.dataset.state = 'loading';
  running = {id, cell, source, timeout: setTimeout(() => stopPython('Execution stopped: 15-second limit'), RUN_LIMIT)};
  for (const item of notebooks.values()) item.updateControls();
  try { worker.postMessage({type: 'run', id, code: source}); }
  catch (_) { failRuntime('Could not send code to the Python worker.'); }
}
function makeNotebook(parent, index, starter) {
  const shell = el('div', '', parent); shell.className = 'notebook';
  const toolbar = el('div', '', shell); toolbar.className = 'notebook-toolbar';
  const language = el('span', '● Python 3', toolbar); language.className = 'notebook-language';
  const run = el('button', '▶ Run code', toolbar); run.type = 'button'; run.className = 'run-code';
  const stop = el('button', '■ Stop', toolbar); stop.type = 'button'; stop.className = 'stop-code';
  const status = el('span', 'Not run', toolbar); status.className = 'cell-status'; status.setAttribute('role','status');
  const inputRow = el('div', '', shell); inputRow.className = 'cell-input';
  const prompt = el('span', 'In [ ]:', inputRow); prompt.className = 'cell-prompt';
  const editorArea = el('div', '', inputRow); editorArea.className = 'editor-area';
  const box = el('textarea', '', editorArea); box.name = 'q' + index; box.value = starter;
  box.spellcheck = false; box.setAttribute('aria-label', 'Python code for question ' + (index + 1));
  const outputHead = el('div', '', shell); outputHead.className = 'output-head';
  el('span', 'OUTPUT', outputHead);
  const clear = el('button', 'Clear output', outputHead); clear.type = 'button'; clear.className = 'clear-output';
  const output = el('pre', 'Run your code to see the output here.', shell); output.className = 'cell-output';
  output.setAttribute('aria-label','Python output'); output.setAttribute('aria-live','polite'); output.tabIndex = 0;
  const foot = el('div', 'Shift + Enter to run · Tab to indent · Each run starts with fresh variables', shell); foot.className = 'notebook-foot';
  const editor = CodeMirror.fromTextArea(box, {
    mode: 'python', theme: 'dracula', lineNumbers: true, indentUnit: 4, tabSize: 4,
    indentWithTabs: false, matchBrackets: true, autoCloseBrackets: true, lineWrapping: false,
    viewportMargin: 20, extraKeys: {
      Tab: cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('    ', 'end'),
      'Shift-Tab': cm => cm.indentSelection('subtract'),
      'Shift-Enter': () => runCell(cell), 'Ctrl-Enter': () => runCell(cell)
    }
  });
  editor.getInputField().setAttribute('aria-label', 'Python code for question ' + (index + 1));
  editor.getWrapperElement().addEventListener('paste', e => e.preventDefault(), true);
  editor.getWrapperElement().addEventListener('drop', e => e.preventDefault(), true);
  const cell = {
    editor, status, prompt, count: 0, outputText: '', record: null,
    updateControls() {
      const isRunning = running?.cell === this;
      run.disabled = !!running || runtimeState === 'loading';
      run.textContent = runtimeState === 'error' ? 'Retry Python setup' : runtimeState === 'loading' ? 'Loading Python…' : '▶ Run code';
      stop.hidden = !isRunning; clear.disabled = isRunning;
      if (runtimeState === 'loading' && !isRunning) run.title = 'Python is loading'; else run.title = runtimeMessage;
    },
    clearOutput() { this.outputText = ''; output.textContent = ''; this.record = null; },
    appendOutput(text, stream) {
      this.outputText += text;
      const part = el('span', text, output); if (stream === 'stderr') part.className = 'stderr';
      output.scrollTop = output.scrollHeight;
    },
    reset() {
      if (running?.cell === this) stopPython('Stopped: response cleared');
      editor.setValue(starter); this.clearOutput(); this.count = 0;
      output.textContent = 'Run your code to see the output here.';
      prompt.textContent = 'In [ ]:'; status.textContent = 'Not run'; status.dataset.state = '';
    }
  };
  editor.on('change', () => { editor.save(); if (active) collect(); });
  run.onclick = () => runCell(cell);
  stop.onclick = () => stopPython();
  clear.onclick = () => { cell.clearOutput(); output.textContent = 'Output cleared.'; status.textContent = 'Not run'; status.dataset.state = ''; if (active) collect(); };
  notebooks.set(index, cell); cell.updateControls();
}
document.getElementById('retryRuntime').onclick = preparePython;
