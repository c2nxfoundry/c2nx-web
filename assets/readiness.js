/* C2NX AI governance readiness check.
   Runs entirely in the browser: no network requests, no storage, no analytics.
   Scoring: questions 1–8 score Yes = 12.5, Partly = 6.25, No / not sure = 0 (max 100).
   Questions 9–10 are context only and change the notes on the result, not the score. */
(() => {
  "use strict";

  const root = document.getElementById("rc");
  if (!root) return;

  const CALL = "mailto:contact@c2nx.com?subject=Governed%20AI%20discovery%20call";
  const POINTS = { yes: 12.5, partly: 6.25, no: 0 };

  // gapRank: lower = shown first when several gaps tie on points.
  const QUESTIONS = [
    { id: "visibility", tag: "Visibility", gapRank: 8,
      text: "Do you know which AI tools your staff use for client work?",
      options: [["yes", "Yes, we keep a list of approved tools"], ["partly", "Roughly, but not everything"], ["no", "No, or not sure"]],
      gap: "You don't have a full picture of which AI tools touch client work" },
    { id: "policy", tag: "Policy", gapRank: 5,
      text: "Is there a written AI acceptable-use policy that staff have signed?",
      options: [["yes", "Yes, written and signed"], ["partly", "Written, but not signed or not current"], ["no", "No, or not sure"]],
      gap: "No signed acceptable-use policy for AI" },
    { id: "identity", tag: "Identity", gapRank: 4,
      text: "Do AI tools sign in through your company identity with multi-factor authentication?",
      options: [["yes", "Yes, all of them"], ["partly", "Some of them"], ["no", "No, or not sure"]],
      gap: "AI tools don't all sign in through your company identity with MFA" },
    { id: "data", tag: "Data", gapRank: 1,
      text: "Is client-confidential data kept out of consumer AI tools by a technical control, not just a rule?",
      hint: "For example, data-loss rules or blocked consumer AI sites on firm devices.",
      options: [["yes", "Yes, enforced on firm devices"], ["partly", "Only a written rule"], ["no", "No, or not sure"]],
      gap: "Client data can reach consumer AI tools without a technical control" },
    { id: "audit", tag: "Audit", gapRank: 3,
      text: "Can you see a log of what AI tools accessed and did?",
      options: [["yes", "Yes, and someone reviews it"], ["partly", "Logs exist, but no one reviews them"], ["no", "No, or not sure"]],
      gap: "No reviewed log of what AI tools accessed or did" },
    { id: "approvals", tag: "Approvals", gapRank: 2,
      text: "Does anything AI can send, pay or delete need a person's approval first?",
      options: [["yes", "Yes, always"], ["partly", "For some actions"], ["no", "No, or not sure"]],
      gap: "AI can send, pay or delete without a person's approval" },
    { id: "owner", tag: "Ownership", gapRank: 6,
      text: "Is one person named as owner of AI governance and incidents?",
      options: [["yes", "Yes, named and written down"], ["partly", "Informally"], ["no", "No, or not sure"]],
      gap: "No one person owns AI governance and incidents" },
    { id: "evidence", tag: "Evidence", gapRank: 7,
      text: "Could you answer the AI section of a security questionnaire today, with evidence?",
      options: [["yes", "Yes, with evidence"], ["partly", "We could answer, but without evidence"], ["no", "No, or not sure"]],
      gap: "You couldn't yet answer an AI security questionnaire with evidence" },
    { id: "size", tag: "About you", context: true,
      text: "How many people work at your firm?",
      options: [["xs", "1–4"], ["s", "5–15"], ["m", "16–50"], ["l", "More than 50"]] },
    { id: "asked", tag: "About you", context: true,
      text: "Has a client, insurer or prime contractor asked how you govern AI?",
      options: [["yes", "Yes"], ["no", "Not yet"], ["unsure", "Not sure"]] }
  ];

  const answers = {};
  let step = -1; // -1 = start screen, 0..9 = questions, 10 = result

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    for (const k of kids) if (k) n.append(k);
    return n;
  };

  function band(score) {
    if (score >= 75) return { name: "Governed", note: "You're ahead of most firms. A governance review can confirm it with evidence you can show clients and insurers." };
    if (score >= 40) return { name: "Partial", note: "The foundations are there, but the gaps below are where an incident or a client questionnaire would hurt." };
    return { name: "Exposed", note: "AI is in use without the controls that would contain a mistake or prove you're in control." };
  }

  function score() {
    return Math.round(QUESTIONS.filter(q => !q.context).reduce((t, q) => t + (POINTS[answers[q.id]] || 0), 0));
  }

  function gaps() {
    return QUESTIONS.filter(q => !q.context && answers[q.id] !== "yes")
      .sort((a, b) => (POINTS[answers[a.id]] || 0) - (POINTS[answers[b.id]] || 0) || a.gapRank - b.gapRank)
      .slice(0, 3);
  }

  function focusHeading() {
    const h = root.querySelector("h1, h2");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: false }); }
  }

  function renderStart() {
    const btn = root.querySelector('[data-action="start"]');
    if (!btn) return;
    btn.hidden = false;
    btn.addEventListener("click", () => { step = 0; render(); });
  }

  function renderQuestion() {
    const q = QUESTIONS[step];
    const name = "rc-" + q.id;
    const fieldset = el("fieldset", { class: "rc-options" },
      el("legend", { class: "rc-legend" }, el("h2", { text: q.text })));
    if (q.hint) fieldset.append(el("p", { class: "rc-hint", text: q.hint }));
    q.options.forEach(([value, label], i) => {
      const id = `${name}-${i}`;
      const input = el("input", { type: "radio", name, id, value });
      if (answers[q.id] === value) input.checked = true;
      input.addEventListener("change", () => { answers[q.id] = value; next.disabled = false; });
      fieldset.append(el("label", { class: "rc-option", for: id }, input, el("span", { text: label })));
    });

    const back = el("button", { type: "button", class: "rc-back", text: "← Back", onclick: () => { step -= 1; render(); } });
    const next = el("button", { type: "button", class: "btn", text: step === QUESTIONS.length - 1 ? "See my result" : "Next",
      onclick: () => { if (answers[q.id]) { step += 1; render(); } } });
    next.disabled = !answers[q.id];

    const pct = Math.round((step / QUESTIONS.length) * 100);
    root.replaceChildren(el("section", { class: "rc-screen", "aria-label": `Question ${step + 1} of ${QUESTIONS.length}` },
      el("div", { class: "rc-meta" }, el("span", { text: `Question ${step + 1} of ${QUESTIONS.length}` }), el("span", { text: q.tag })),
      el("div", { class: "rc-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": "Progress" },
        el("i", { style: `width:${pct}%` })),
      el("form", { class: "rc-form", onsubmit: e => { e.preventDefault(); next.click(); } }, fieldset),
      el("div", { class: "rc-nav" }, back, next)));
    focusHeading();
  }

  function renderResult() {
    const s = score();
    const b = band(s);
    const list = el("ol", { class: "rc-gaps" });
    const g = gaps();
    g.forEach(q => list.append(el("li", { text: q.gap })));

    const notes = [];
    if (answers.size === "s") notes.push("Firms of 5–15 people fit our founding-client program.");
    if (answers.size === "xs" || answers.size === "l") notes.push("Ask us about fit: our standard install is sized for 5–50 people.");
    if (answers.asked === "yes") notes.push("You've already been asked. The install includes an evidence pack built to answer that questionnaire.");

    const call = el("a", { class: "btn", href: CALL, text: "Request a discovery call" });
    const print = el("button", { type: "button", class: "rc-back", text: "Print or save this result", onclick: () => window.print() });
    const again = el("button", { type: "button", class: "rc-back", text: "Start over",
      onclick: () => { for (const k of Object.keys(answers)) delete answers[k]; step = 0; render(); } });

    root.replaceChildren(el("section", { class: "rc-screen rc-result", "aria-labelledby": "rc-score-title" },
      el("span", { class: "kicker", text: "Your readiness score" }),
      el("div", { class: "rc-score" },
        el("h2", { id: "rc-score-title" }, el("span", { class: "rc-num", text: String(s) }), el("span", { class: "rc-of", text: " / 100" })),
        el("span", { class: "rc-band", text: b.name })),
      el("div", { class: "rc-bar", "aria-hidden": "true" }, el("i", { style: `width:${s}%` })),
      el("p", { class: "lead", text: b.note }),
      g.length ? el("h3", { text: g.length === 1 ? "Your top gap" : `Your top ${g.length === 2 ? "two" : "three"} gaps` }) : null,
      g.length ? list : null,
      g.length ? el("p", { class: "rc-close", text: "A governed install closes these inside your own accounts in about two weeks." }) : null,
      ...notes.map(t => el("p", { class: "rc-note", text: t })),
      el("div", { class: "actions" }, call),
      el("div", { class: "rc-nav rc-tools" }, print, again),
      el("p", { class: "fine", text: "A self-check, not a compliance assessment. Your answers were never sent or stored." })));
    focusHeading();
  }

  function render() {
    if (step < 0) return renderStart();
    if (step >= QUESTIONS.length) return renderResult();
    return renderQuestion();
  }

  render();
})();
