const $ = id => document.getElementById(id);
const KEY = "da-assessment-v3", MINUTES = 30, TOTAL = MCQ.length + CODE.length;
const el = (tag, text, parent) => { const e = document.createElement(tag); e.textContent = text; parent.append(e); return e; };
let state = null, active = false, tick, current = 0;
const seen = new Set(), marked = new Set();

function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

function render() {
  [...MCQ, ...CODE].forEach((q, i) => {
    const set = el("fieldset", "", $("form"));
    el("legend", `Question ${i + 1} of ${TOTAL} · ${i < MCQ.length ? "Multiple choice" : "Coding"}`, set);
    el("p", q[0], set).className = "question";
    el("button", i + 1, $("palette")).onclick = () => show(i);
    if (i < MCQ.length) q[1].forEach((text, j) => {
      const label = el("label", "", set); label.className = "opt";
      const radio = el("input", "", label); radio.type = "radio"; radio.name = "q" + i; radio.value = j;
      label.append(" " + text);
    });
    else {
      makeNotebook(set, i, q[1]);
    }
  });
}

function collect() {
  const data = new FormData($("form"));
  state.answers = Array.from({ length: TOTAL }, (_, i) => {
    if (i < MCQ.length) return data.get("q" + i) ?? "";
    const code = notebooks.get(i).editor.getValue();
    return code.trim() === CODE[i - MCQ.length][1].trim() ? "" : code;
  });
  state.outputs = Object.fromEntries([...notebooks].filter(([, cell]) => cell.record).map(([i, cell]) => [i, {
    text: cell.record.text, status: cell.record.status, count: cell.record.count,
    stale: cell.record.source !== cell.editor.getValue()
  }]));
  $("count").textContent = `${state.answers.filter(a => a.trim()).length} of ${TOTAL} answered`;
  [...$("palette").children].forEach((b, i) => {
    b.className = [marked.has(i) ? "marked" : "", state.answers[i].trim() ? "ans" : seen.has(i) && !marked.has(i) ? "seen" : "", i === current ? "current" : ""].join(" ");
  });
  save();
}
function show(i) {
  current = Math.max(0, Math.min(TOTAL - 1, i)); seen.add(current);
  [...$("form").children].forEach((set, j) => set.hidden = j !== current);
  $("prev").disabled = current === 0;
  $("next").textContent = current === TOTAL - 1 ? "Save" : "Save & next";
  document.querySelector(".scroll").scrollTop = 0;
  notebooks.get(current)?.editor.refresh();
  collect();
}
$("prev").onclick = () => show(current - 1);
$("next").onclick = () => { marked.delete(current); show(current + 1); };
$("mark").onclick = () => { marked.add(current); show(current + 1); };
$("clear").onclick = () => {
  if (notebooks.has(current)) notebooks.get(current).reset();
  else $("form").children[current].querySelectorAll("input").forEach(f => f.checked = false);
  collect();
};
$("form").oninput = collect;
$("form").onsubmit = e => e.preventDefault();

$("begin").onclick = async () => {
  const name = $("name").value.trim();
  if (!name) return $("error").textContent = "Enter your full name to start.";
  try { await document.documentElement.requestFullscreen(); }
  catch { return $("error").textContent = "Full screen is not available. Use Chrome, Edge or Firefox on a computer."; }
  state = { name, start: Date.now(), end: Date.now() + MINUTES * 60000, answers: [] };
  active = true;
  render();
  $("who").textContent = name;
  $("start").hidden = true; $("test").hidden = false;
  show(0);
  timer(); tick = setInterval(timer, 500);
};

function timer() {
  const left = Math.max(0, Math.ceil((state.end - Date.now()) / 1000));
  $("timer").textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  $("timer").classList.toggle("low", left <= 300);
  if (!left) finish("Time is up. Your assessment was submitted automatically.");
}

function finish(reason) {
  if (!active) return;
  closePython(); collect(); active = false; clearInterval(tick);
  state.reason = reason; state.finished = Date.now(); save();
  $("confirm").close();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  showReport();
}

document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) finish("Your assessment has ended because you exited full screen."); });
document.addEventListener("visibilitychange", () => { if (document.hidden) finish("Your assessment has ended because you changed the tab or minimised the window."); });
window.addEventListener("blur", () => finish("Your assessment has ended because you switched to another window."));
window.addEventListener("beforeunload", e => { if (active) e.preventDefault(); });
window.addEventListener("pagehide", () => finish("Your assessment has ended because the page was closed or refreshed."));
document.addEventListener("keydown", e => { if (e.key === "Escape") finish("Your assessment has ended because you pressed Esc."); });
document.addEventListener("contextmenu", e => { if (active) e.preventDefault(); });
document.addEventListener("copy", e => { if (active) e.preventDefault(); });

$("submit").onclick = () => {
  const blank = state.answers.filter(a => !a.trim()).length;
  $("confirmText").textContent = `${blank ? blank + " unanswered. " : ""}Submit your assessment? You cannot change answers afterwards.`;
  $("confirm").showModal();
};
$("yes").onclick = () => finish("Your assessment was submitted.");
$("no").onclick = () => $("confirm").close();

const score = () => MCQ.filter((q, i) => state.answers[i] === String(q[2])).length;
const answerText = i => { const a = state.answers[i] || ""; if (!a.trim()) return "Not answered"; return i < MCQ.length ? MCQ[i][1][a] : a; };

function outputLabel(output) { return `Last run [${output.count}]: ${output.status}${output.stale ? " (code changed after this run)" : ""}`; }

function showReport() {
  $("start").hidden = $("test").hidden = true; $("done").hidden = false;
  $("reason").textContent = state.reason;
  const box = $("summary");
  box.textContent = "";
  el("p", `Candidate: ${state.name}`, box).className = "candidate";

  const grid = el("div", "", box);
  grid.className = "stats";
  const seconds = Math.round((state.finished - state.start) / 1000);
  [
    ["MCQ score", `${score()} / ${MCQ.length}`],
    ["Answered", `${state.answers.filter(a => a.trim()).length} / ${TOTAL}`],
    ["Time taken", `${Math.floor(seconds / 60)}m ${seconds % 60}s`]
  ].forEach(([label, value]) => {
    const card = el("div", "", grid);
    el("strong", value, card);
    el("span", label, card);
  });

  el("p", "Coding answers will be reviewed manually.", box).className = "score-note";
  $("report").textContent = "";
  [...MCQ, ...CODE].forEach((q, i) => {
    el("h3", `${i + 1}. ${q[0]}`, $("report")); el("pre", answerText(i), $("report"));
    const output = state.outputs?.[i];
    if (output) { el("p", outputLabel(output), $("report")); el("pre", output.text, $("report")); }
  });
}

$("pdf").onclick = () => {
  const doc = new jspdf.jsPDF(); let y = 20;
  const write = (text, size = 11, style = "normal", font = "helvetica") => {
    doc.setFont(font, style); doc.setFontSize(size);
    for (const line of doc.splitTextToSize(text, 180)) {
      if (y > 282) { doc.addPage(); y = 20; }
      doc.text(line, 15, y); y += size * 0.5;
    }
    y += 2;
  };
  write("Data Analysis Intern Assessment", 17, "bold");
  write(`Name: ${state.name}\nDate: ${new Date(state.start).toLocaleString()}\nTime taken: ${Math.round((state.finished - state.start) / 60000)} min\nStatus: ${state.reason}\nMCQ score: ${score()} / ${MCQ.length}\nCoding (${CODE.length} questions): pending manual review`);
  [...MCQ, ...CODE].forEach((q, i) => {
    y += 4; write(`${i + 1}. ${q[0]}`, 11, "bold");
    const mark = i < MCQ.length ? (state.answers[i] === String(MCQ[i][2]) ? "  (Correct)" : "  (Incorrect)") : "";
    if (i < MCQ.length) write("Answer: " + answerText(i) + mark);
    else {
      write(answerText(i).replace(/\t/g, "    "), 10, "normal", "courier");
      const output = state.outputs?.[i];
      if (output) { write(outputLabel(output), 10, "bold"); write(output.text, 9, "normal", "courier"); }
    }
  });
  doc.save(`assessment-${state.name.replace(/\W+/g, "-")}.pdf`);
};

$("send").onclick = () => {
  const file = `assessment-${state.name.replace(/\W+/g, "-")}.pdf`;
  const params = new URLSearchParams({
    view: "cm", fs: "1",
    to: "connect.darshanparmar@gmail.com",
    su: `Data Analysis Assessment - ${state.name}`,
    body: `Hello,\n\n${state.name} has completed the Data Analysis Intern Assessment.\n\nThe report is attached: ${file}\n\nRegards,\n${state.name}`
  });
  window.open("https://mail.google.com/mail/?" + params, "_blank");
  $("pdf").click();
};

// A saved attempt means the page was reopened: show its report, never restart.
const old = read();
if (old) {
  state = old;
  if (!state.finished) { state.reason = "Your assessment ended because the page was closed or refreshed."; state.finished = Date.now(); save(); }
  showReport();
} else {
  preparePython();
}
