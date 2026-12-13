# Data Analysis Intern Assessment — Notebook Edition

10 questions (5 easy MCQs, 2 moderate MCQs, 3 Python/NumPy/Pandas coding questions), 30 minutes.

## Run locally

1. Extract the ZIP and open a terminal in `da-assessment`.
2. Run `python3 -m http.server 8000` (Windows: `py -m http.server 8000`).
3. Open http://localhost:8000 in Chrome, Edge, or Firefox. Allow Python to finish loading before starting.

Do not double-click index.html: browser security rules may block the Python worker on file:// URLs. Deploy the entire directory to GitHub Pages, Netlify or Vercel for online use.

## Notebook

- Locally bundled CodeMirror 5.58.3 (MIT) with Dracula theme, Python syntax highlighting, line numbers, bracket matching and indentation.
- Pyodide 0.27.7 loads from jsDelivr (internet needed, including NumPy and Pandas downloads). Python runs in a browser worker; no application backend is required.
- Run with the button or Shift+Enter / Ctrl+Enter; each run uses fresh Python variables. Standard output, errors and final expression text are displayed. Interactive input and rich plots are not supported.
- Stop or a 15-second execution limit terminates the worker and reloads it; the timer remains active. Runtime setup failure permits a coding-only (manual review) fallback; retry before beginning when possible.
- Starter code does not count as an answer until changed. Clear response restores starter code. Last completed execution output is included in the PDF, flagged if the code changed afterward.

## Administration

Edit `questions.js` to change questions. Change `MINUTES` in `app.js` for duration. To reset a test, outside the active assessment, open the browser console and run:

    localStorage.removeItem("da-assessment-v3"); location.reload()

## Limits

This is a static, informal assessment, not a secure proctoring system. The MCQ key is client-side, local storage can be cleared, and a second device cannot be detected. A worker isolates execution from the page UI but is not a security sandbox for adversarial Python. Do not host on a domain containing sensitive data. Students must send their reports; coding is evaluated manually. An internet outage may prevent Python runtime startup/restart.
