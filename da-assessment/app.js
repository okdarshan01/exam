const $ = id => document.getElementById(id);

const KEY = "da-assessment-v4";
const MINUTES = 30;
const TOTAL = QUESTIONS.length;

const el = (tag, text, parent) => {
    const e = document.createElement(tag);
    e.textContent = text;
    parent.append(e);
    return e;
};

let state = null;
let active = false;
let tick;
let current = 0;

const seen = new Set();
const marked = new Set();
const controls = new Map();

const TYPES = {
    mcq: "Multiple choice",
    code: "Coding",
    case: "Case study",
    order: "Arrange steps",
    match: "Match the columns"
};


// ==========================================
// LOCAL STORAGE
// ==========================================

function read() {
    try {
        return JSON.parse(localStorage.getItem(KEY));
    } catch {
        return null;
    }
}

function save() {
    try {
        localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
}


// ==========================================
// MULTIPLE CHOICE
// ==========================================

function renderMCQ(parent, q, index) {

    if (q.snippet) {
        el("pre", q.snippet, parent).className = "code-preview";
    }

    q.options.forEach((option, j) => {

        const label = el("label", "", parent);
        label.className = "opt";

        const radio = el("input", "", label);

        radio.type = "radio";
        radio.name = "q" + index;
        radio.value = j;

        label.append(" " + option);
    });
}


// ==========================================
// CASE STUDY
// ==========================================

function renderCase(parent, index) {

    const box = el("textarea", "", parent);

    box.name = "q" + index;
    box.className = "case-answer";
    box.placeholder = "Write your analytical approach here...";

    box.onpaste = box.ondrop = e => e.preventDefault();

    controls.set(index, {
        read: () => box.value.trim(),
        reset: () => {
            box.value = "";
        }
    });
}


// ==========================================
// ARRANGE STEPS
// ==========================================

function renderOrder(parent, q, index) {

    let order = q.steps.map((_, i) => i);
    let touched = false;

    const container = el("div", "", parent);
    container.className = "order-container";

    function draw() {

        container.textContent = "";

        order.forEach((stepIndex, position) => {

            const row = el("div", "", container);
            row.className = "order-row";

            el("span", position + 1 + ".", row)
                .className = "step-number";

            el("span", q.steps[stepIndex], row)
                .className = "step-text";

            const up = el("button", "↑", row);
            up.type = "button";
            up.className = "arrow-button";
            up.disabled = position === 0;
            up.setAttribute("aria-label", "Move step up");

            const down = el("button", "↓", row);
            down.type = "button";
            down.className = "arrow-button";
            down.disabled = position === order.length - 1;
            down.setAttribute("aria-label", "Move step down");

            up.onclick = () => move(position, -1);
            down.onclick = () => move(position, 1);
        });
    }

    function move(position, direction) {

        const next = position + direction;

        if (next < 0 || next >= order.length) return;

        [order[position], order[next]] =
            [order[next], order[position]];

        touched = true;

        draw();
        collect();
    }

    controls.set(index, {

        read: () => touched
            ? JSON.stringify(order)
            : "",

        reset: () => {
            order = q.steps.map((_, i) => i);
            touched = false;
            draw();
        }
    });

    draw();
}


// ==========================================
// MATCH THE COLUMNS
// ==========================================

function renderMatch(parent, q, index) {

    const table = el("table", "", parent);
    table.className = "match-table";

    const header = el("tr", "", el("thead", "", table));

    el("th", "Column A - Operation", header);
    el("th", "Column B - Purpose", header);

    const body = el("tbody", "", table);
    const selects = [];

    q.left.forEach((item, i) => {

        const row = el("tr", "", body);

        el("td", item, row);

        const cell = el("td", "", row);
        const select = el("select", "", cell);

        select.className = "match-select";
        select.setAttribute(
            "aria-label",
            "Match operation " + (i + 1)
        );

        const placeholder = el(
            "option",
            "Select matching purpose",
            select
        );

        placeholder.value = "";

        q.right.forEach((option, j) => {

            const opt = el("option", option, select);
            opt.value = String(j);
        });

        selects.push(select);

        select.onchange = () => {
            updateOptions();
            collect();
        };
    });

    function updateOptions() {

        const used = selects
            .map(s => s.value)
            .filter(v => v !== "");

        selects.forEach(select => {

            [...select.options].forEach(option => {

                option.disabled =
                    option.value !== "" &&
                    option.value !== select.value &&
                    used.includes(option.value);
            });
        });
    }

    controls.set(index, {

        read: () => {

            const values = selects.map(s =>
                s.value === "" ? null : Number(s.value)
            );

            return values.some(v => v !== null)
                ? JSON.stringify(values)
                : "";
        },

        reset: () => {
            selects.forEach(s => s.value = "");
            updateOptions();
        }
    });
}


// ==========================================
// RENDER ALL QUESTIONS
// ==========================================

function render() {

    QUESTIONS.forEach((q, i) => {

        const set = el("fieldset", "", $("form"));

        el(
            "legend",
            `Question ${i + 1} of ${TOTAL} · ${TYPES[q.type]}`,
            set
        );

        el("p", q.question, set).className = "question";

        const button = el("button", i + 1, $("palette"));
        button.onclick = () => show(i);

        switch (q.type) {

            case "mcq":
                renderMCQ(set, q, i);
                break;

            case "code":
                makeNotebook(set, i, q.starter);
                break;

            case "case":
                renderCase(set, i);
                break;

            case "order":
                renderOrder(set, q, i);
                break;

            case "match":
                renderMatch(set, q, i);
                break;
        }
    });
}


// ==========================================
// SAVE ANSWERS
// ==========================================

function collect() {

    if (!active || !state) return;

    const data = new FormData($("form"));

    state.answers = QUESTIONS.map((q, i) => {

        if (q.type === "mcq") {
            return data.get("q" + i) ?? "";
        }

        if (q.type === "code") {

            const code = notebooks.get(i)?.editor.getValue() ?? "";

            return code.trim() === q.starter.trim()
                ? ""
                : code;
        }

        return controls.get(i)?.read() ?? "";
    });

    state.outputs = Object.fromEntries(
        [...notebooks]
            .filter(([, cell]) => cell.record)
            .map(([i, cell]) => [
                i,
                {
                    text: cell.record.text,
                    status: cell.record.status,
                    count: cell.record.count,
                    stale:
                        cell.record.source !==
                        cell.editor.getValue()
                }
            ])
    );

    const answered = state.answers.filter(a => a.trim()).length;

    $("count").textContent =
        `${answered} of ${TOTAL} answered`;

    [...$("palette").children].forEach((button, i) => {

        button.className = [
            marked.has(i) ? "marked" : "",
            state.answers[i].trim()
                ? "ans"
                : seen.has(i) && !marked.has(i)
                    ? "seen"
                    : "",
            i === current ? "current" : ""
        ].join(" ");
    });

    save();
}


// ==========================================
// QUESTION NAVIGATION
// ==========================================

function show(i) {

    current = Math.max(0, Math.min(TOTAL - 1, i));

    seen.add(current);

    [...$("form").children].forEach((set, j) => {
        set.hidden = j !== current;
    });

    $("prev").disabled = current === 0;

    $("next").textContent =
        current === TOTAL - 1 ? "Save" : "Save & next";

    document.querySelector(".scroll").scrollTop = 0;

    notebooks.get(current)?.editor.refresh();

    collect();
}

$("prev").onclick = () => show(current - 1);

$("next").onclick = () => {
    marked.delete(current);
    show(current + 1);
};

$("mark").onclick = () => {
    marked.add(current);
    show(current + 1);
};

$("clear").onclick = () => {

    if (notebooks.has(current)) {

        notebooks.get(current).reset();

    } else if (controls.has(current)) {

        controls.get(current).reset();

    } else {

        $("form").children[current]
            .querySelectorAll("input")
            .forEach(input => input.checked = false);
    }

    collect();
};

$("form").oninput = collect;
$("form").onsubmit = e => e.preventDefault();


// ==========================================
// START ASSESSMENT
// ==========================================

$("begin").onclick = async () => {

    const name = $("name").value.trim();

    if (!name) {
        $("error").textContent = "Enter your full name.";
        return;
    }

    try {
        await document.documentElement.requestFullscreen();
    } catch {
        $("error").textContent =
            "Full screen is not available. Use a desktop browser.";
        return;
    }

    state = {
        name,
        start: Date.now(),
        end: Date.now() + MINUTES * 60000,
        answers: [],
        outputs: {}
    };

    active = true;

    render();

    $("who").textContent = name;
    $("start").hidden = true;
    $("test").hidden = false;

    show(0);

    timer();

    tick = setInterval(timer, 500);
};


// ==========================================
// TIMER
// ==========================================

function timer() {

    const left = Math.max(
        0,
        Math.ceil((state.end - Date.now()) / 1000)
    );

    const minutes = String(
        Math.floor(left / 60)
    ).padStart(2, "0");

    const seconds = String(
        left % 60
    ).padStart(2, "0");

    $("timer").textContent = `${minutes}:${seconds}`;

    $("timer").classList.toggle("low", left <= 300);

    if (!left) {
        finish("Time is up. Assessment submitted automatically.");
    }
}


// ==========================================
// FINISH AND SECURITY RESTRICTIONS
// ==========================================

function finish(reason) {

    if (!active) return;

    closePython();
    collect();

    active = false;

    clearInterval(tick);

    state.reason = reason;
    state.finished = Date.now();

    save();

    $("confirm").close();

    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }

    showReport();
}

document.addEventListener("fullscreenchange", () => {

    if (!document.fullscreenElement) {
        finish("Assessment ended because you exited full screen.");
    }
});

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
        finish("Assessment ended because you switched tabs.");
    }
});

window.addEventListener("blur", () => {
    finish("Assessment ended because you switched windows.");
});

window.addEventListener("beforeunload", e => {

    if (active) e.preventDefault();
});

window.addEventListener("pagehide", () => {
    finish("Assessment ended because the page was closed or refreshed.");
});

document.addEventListener("keydown", e => {

    if (e.key === "Escape") {
        finish("Assessment ended because you pressed Esc.");
    }
});

document.addEventListener("contextmenu", e => {

    if (active) e.preventDefault();
});

document.addEventListener("copy", e => {

    if (active) e.preventDefault();
});

$("submit").onclick = () => {

    const blank = state.answers.filter(a => !a.trim()).length;

    $("confirmText").textContent =
        `${blank ? blank + " unanswered. " : ""}` +
        "Submit your assessment? You cannot change answers afterwards.";

    $("confirm").showModal();
};

$("yes").onclick = () => finish("Assessment submitted successfully.");

$("no").onclick = () => $("confirm").close();


// ==========================================
// AUTOMATIC EVALUATION
// ==========================================

function isObjective(q) {

    return ["mcq", "order", "match"].includes(q.type);
}

function isCorrect(q, index) {

    const answer = state.answers[index];

    if (!answer) return false;

    if (q.type === "mcq") {
        return answer === String(q.correct);
    }

    if (q.type === "order" || q.type === "match") {

        try {
            return JSON.stringify(JSON.parse(answer)) ===
                JSON.stringify(q.correct);
        } catch {
            return false;
        }
    }

    return false;
}

function score() {

    return QUESTIONS.filter(
        (q, i) => isObjective(q) && isCorrect(q, i)
    ).length;
}

function objectiveTotal() {

    return QUESTIONS.filter(isObjective).length;
}

function answerText(i) {

    const q = QUESTIONS[i];
    const answer = state.answers[i] || "";

    if (!answer.trim()) return "Not answered";

    if (q.type === "mcq") {
        return q.options[Number(answer)];
    }

    if (q.type === "order") {

        return JSON.parse(answer)
            .map((id, position) =>
                `${position + 1}. ${q.steps[id]}`
            )
            .join("\n");
    }

    if (q.type === "match") {

        return JSON.parse(answer)
            .map((id, position) =>
                `${q.left[position]}: ${
                    id === null
                        ? "Not matched"
                        : q.right[id]
                }`
            )
            .join("\n");
    }

    return answer;
}

function outputLabel(output) {

    return `Last run [${output.count}]: ${output.status}` +
        (output.stale ? " (code changed after execution)" : "");
}


// ==========================================
// ASSESSMENT REPORT
// ==========================================

function showReport() {

    $("start").hidden = true;
    $("test").hidden = true;
    $("done").hidden = false;

    $("reason").textContent = state.reason;

    const box = $("summary");
    box.textContent = "";
    el("p", `Candidate: ${state.name}`, box).className = "candidate";

    const grid = el("div", "", box);
    grid.className = "stats";
    const seconds = Math.round((state.finished - state.start) / 1000);
    [
        ["MCQ score", `${score()} / ${objectiveTotal()}`],
        ["Answered", `${state.answers.filter(a => a.trim()).length} / ${TOTAL}`],
        ["Time taken", `${Math.floor(seconds / 60)}m ${seconds % 60}s`]
    ].forEach(([label, value]) => {
        const card = el("div", "", grid);
        el("strong", value, card);
        el("span", label, card);
    });

    el("p", "Coding and case study answers will be reviewed manually.", box).className = "score-note";

    $("report").textContent = "";

    QUESTIONS.forEach((q, i) => {

        el("h3", `${i + 1}. ${q.question}`, $("report"));

        if (q.snippet) {
            el("pre", q.snippet, $("report"));
        }

        el("pre", answerText(i), $("report"));

        if (isObjective(q) && state.answers[i]) {

            el(
                "p",
                isCorrect(q, i) ? "Correct" : "Incorrect",
                $("report")
            );
        }

        const output = state.outputs?.[i];

        if (output) {

            el("p", outputLabel(output), $("report"));
            el("pre", output.text, $("report"));
        }
    });
}


// ==========================================
// PDF GENERATION
// ==========================================

$("pdf").onclick = () => {

    const doc = new jspdf.jsPDF();

    let y = 20;

    function write(text, size = 11, style = "normal", font = "helvetica") {

        doc.setFont(font, style);
        doc.setFontSize(size);

        const lines = doc.splitTextToSize(String(text), 180);

        for (const line of lines) {

            if (y > 282) {

                doc.addPage();
                y = 20;
            }

            doc.text(line, 15, y);
            y += size * 0.5;
        }

        y += 3;
    }

    write("Data Analysis Intern Assessment", 17, "bold");

    write(`Name: ${state.name}`);
    write(`Date: ${new Date(state.start).toLocaleString()}`);

    write(
        `Time taken: ${
            Math.round((state.finished - state.start) / 60000)
        } minutes`
    );

    write(`Status: ${state.reason}`);
    write(`Objective score: ${score()} / ${objectiveTotal()}`);

    write("Coding and case study: Pending manual evaluation");

    QUESTIONS.forEach((q, i) => {

        y += 5;

        write(`${i + 1}. ${q.question}`, 11, "bold");

        if (q.snippet) {
            write(q.snippet, 10, "normal", "courier");
        }

        write("Answer:", 10, "bold");

        write(
            answerText(i),
            10,
            "normal",
            q.type === "code" ? "courier" : "helvetica"
        );

        if (isObjective(q) && state.answers[i]) {

            write(
                isCorrect(q, i) ? "Result: Correct" : "Result: Incorrect",
                10,
                "bold"
            );
        }

        const output = state.outputs?.[i];

        if (output) {

            write(outputLabel(output), 10, "bold");
            write(output.text, 9, "normal", "courier");
        }
    });

    doc.save(
        `assessment-${state.name.replace(/\W+/g, "-")}.pdf`
    );
};


// ==========================================
// RESTORE PREVIOUS ATTEMPT
// ==========================================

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

const old = read();

if (old) {

    state = old;

    if (!state.finished) {

        state.reason =
            "Assessment ended because the page was closed or refreshed.";

        state.finished = Date.now();

        save();
    }

    showReport();

} else {

    preparePython();
}
