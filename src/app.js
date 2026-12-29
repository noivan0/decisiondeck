import { parseReport, summarize, toMarkdown } from "./parser.js";

const KEY = "decisiondeck.v1";
const $ = (id) => document.getElementById(id);
let items = load();

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? []; }
  catch { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(items)); }

const SAMPLE = `Nightly pipeline report — 4 agents, 37 runs
Revenue check completed: 0 won across 5 measured surfaces, verified
Publish blocked: approval card denied for episode EP2, needs sign-off
Trend scan done: 262 new items collected, 36 contests verified
Risk: duplicate titles still suppressing search indexing, 126 groups cleaned
Decision needed: approve the new pricing page CTA before Friday deploy
Funnel fix deployed and live: archive page now links to pricing, verified 200
Token usage warning: weekly quota at 40%, 6 days left until reset
Kiro login blocked: device code expired twice, awaiting user approval`;

function render() {
  const s = summarize(items);
  $("stats").innerHTML = [
    [s.open, "open decisions", ""], [s.blocked, "blocked", "s-blocked"],
    [s.awaitingApproval, "awaiting approval", "s-approve"], [s.decided, "decided by you", ""],
    [s.done, "done by agents", "s-done"],
  ].map(([n, label, cls]) => `<div class="stat ${cls}"><b>${n}</b><span>${label}</span></div>`).join("");
  const total = s.open + s.decided;
  $("progress").hidden = !total;
  if (total) {
    const pct = Math.round((s.decided / total) * 100);
    $("barFill").style.width = pct + "%";
    $("barLabel").textContent = s.open ? `${pct}% cleared — ${s.open} to go` : "Inbox zero. Every decision cleared.";
  }

  const sorted = [...items].sort((a, b) =>
    (a.status === "open" ? 0 : 1) - (b.status === "open" ? 0 : 1) || b.severity - a.severity);
  $("empty").style.display = items.length ? "none" : "block";
  const nextId = sorted.find((i) => i.status === "open")?.id;
  $("queue").innerHTML = sorted.map((i) => `
    <li class="item ${i.id === nextId ? "next" : ""} ${i.status !== "open" && i.status !== "done" ? "decided" : ""}">
      <div class="meta">${i.id === nextId ? '<span class="next-tag">▶ Next decision</span>' : ""}<span class="badge b-${i.kind}">${i.kind}</span>
        <span>${i.source}</span><span>status: ${i.status}</span>
        ${i.evidence.metrics.map((m) => `<span>· ${m}</span>`).join("")}</div>
      <p>${escapeHtml(i.title)}</p>
      ${i.evidence.links.map((l) => `<div><a href="${l}" target="_blank" rel="noopener">${l}</a></div>`).join("")}
      ${i.status === "open" ? `<div class="actions">
        <button class="act-approved" data-act="approved" data-id="${i.id}">✓ Approve <kbd>A</kbd></button>
        <button data-act="held" data-id="${i.id}">Hold <kbd>H</kbd></button>
        <button class="act-rejected" data-act="rejected" data-id="${i.id}">✕ Reject <kbd>R</kbd></button></div>` : ""}
    </li>`).join("");
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function decide(id, status) {
  const it = items.find((i) => i.id === id);
  if (it) { it.status = status; save(); render(); }
}

$("queue").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (b) decide(b.dataset.id, b.dataset.act);
});

$("importBtn").onclick = () => {
  const text = $("input").value.trim();
  if (!text) { $("msg").textContent = "Paste a report first — or load the sample."; return; }
  const added = parseReport(text);
  items = [...added, ...items];
  $("input").value = "";
  $("msg").textContent = added.length
    ? `Added ${added.length} items. Blockers and approvals are ranked first.`
    : "No decision lines found in that text.";
  save(); render();
};

const loadSample = () => { $("input").value = SAMPLE; $("importBtn").click(); };
$("sampleBtn").onclick = loadSample;
$("sampleBtn2").onclick = loadSample;

$("exportBtn").onclick = () => {
  const blob = new Blob([toMarkdown(items)], { type: "text/markdown" });
  const a = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(blob), download: "decisiondeck-export.md",
  });
  a.click(); URL.revokeObjectURL(a.href);
};

$("clearBtn").onclick = () => {
  items = items.filter((i) => i.status === "open");
  save(); render();
};

document.addEventListener("keydown", (e) => {
  if (e.target.matches("textarea,input")) return;
  const first = items.filter((i) => i.status === "open")
    .sort((a, b) => b.severity - a.severity)[0];
  if (!first) return;
  const map = { a: "approved", h: "held", r: "rejected" };
  if (map[e.key.toLowerCase()]) decide(first.id, map[e.key.toLowerCase()]);
});

render();
