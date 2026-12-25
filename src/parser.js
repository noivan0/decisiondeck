// DecisionDeck core: turn raw AI-agent run reports into a decision queue.
// Pure functions, no DOM — shared by the browser app and the test suite.
//
// Why not keyword matching (2026-12-23 escalation, claims in docs/PROOF.md):
// a naive signal-word classifier misclassified 10/12 adversarial probe lines —
// "not blocked anymore", "previously blocked, now deployed", "failed tests: 0",
// quoted examples, Korean reports, "approval not needed", "risk resolved".
// In a decision inbox those errors are the product failing: resolved work
// re-enters the queue as a blocker and real Korean blockers vanish as notes.
// classifyLine therefore resolves, in order: quotation scope, hypotheticals,
// negation scope, resolution/temporal order, zero-counts, config nouns,
// then plain signals (English + Korean). Accuracy is measured on a labeled
// adversarial corpus (bench/adversarial.mjs), not asserted.

const SEVERITY = { blocked: 3, approve: 2, risk: 2, note: 1, done: 0 };
const SIGNALS = [
  { kind: "blocked", re: /\b(blocked|stuck|failed|failing|failure|error|denied|rejected|rejecting|expired|timed out|timeout|outage|crashing|dying|prevents|unable to)\b|차단|막힘|실패|오류|거부|거절|만료|중단됨/i },
  { kind: "approve", re: /\b(approve|approval|confirm|sign[- ]?off|go\/no[- ]?go|decision needed|awaiting|need\w* (a human|your|operator) (to )?(ok|approve|confirm|decide))\b|승인|결정 필요|확인 필요|대기 중|검토 요청/i },
  { kind: "risk", re: /\b(risk|warning|caution|regression|degraded|anomaly|spike|drop|lagging|climbing|nearly exhausted)\b|위험|경고|주의|성능 저하|이상 징후/i },
  { kind: "done", re: /\b(done|completed|published|deployed|shipped|passed|verified|live|resolved|fixed|recovered|restored|green|uploaded|sent|delivered|healthy|in prod)\b|완료|배포됨|통과|검증됨|해결됨|게시됨|정상화/i },
];
const DONE_RE = SIGNALS[3].re, BLOCKED_RE = SIGNALS[0].re;

const URL_RE = /https?:\/\/[^\s)\"'<>]+/g;
const METRIC_RE = /(\d[\d,]*(?:\.\d+)?)\s*(%|ms|s|sec|min|users?|items?|reports?|runs?|won|usd|\$|₩)/gi;

function verdict(kind) { return { kind, severity: SEVERITY[kind] }; }

export function classifyLine(line) {
  const raw = String(line);
  // 1. Quotation scope: a signal that only appears inside quotes is being
  //    mentioned, not asserted ("the word 'blocked' in the docs example").
  const unquoted = raw.replace(/"[^"]*"|'[^']*'|`[^`]*`/g, " ").trim();
  const text = unquoted.length >= 4 ? unquoted : raw;
  const low = text.toLowerCase();

  // 2. Hypotheticals are contingency plans, not open blockers.
  if (/^\s*(if|when)\b[^.]*\b(fails?|blocked|error|timeout)\b/i.test(text)
      && !/\b(now|currently|already)\b/i.test(text)) return verdict("note");

  // 3. Unresolved is a blocker; resolved/fixed (without negation) is done —
  //    even when the same line names the original failure ("error resolved").
  if (/\b(unresolved|not fixed|still failing|still blocked)\b|미해결|아직 실패/i.test(text))
    return verdict("blocked");
  if (/\b(resolved|fixed|recovered|restored|cleared)\b|해결됨|복구됨/i.test(text)
      && !/\b(needs?|awaiting|pending)\b[^.]*\b(fix|resolution)\b/i.test(text))
    return verdict("done");

  // 4. Temporal order: earlier blocker superseded by later completion
  //    ("previously blocked, now deployed and live").
  const blockAt = low.search(BLOCKED_RE), doneAt = low.search(DONE_RE);
  if (blockAt >= 0 && doneAt > blockAt
      && /\b(now|previously|anymore|after|then)\b|이제|이후/i.test(text.slice(blockAt)))
    return verdict("done");

  // 4b. Reverse temporal: completion superseded by a later failure
  //     ("deployed v2 but checkout is failing") is a blocker again.
  if (doneAt >= 0 && blockAt > doneAt && /\b(but|however|yet)\b/i.test(text.slice(doneAt, blockAt)))
    return verdict("blocked");
  // 4c. Explicit warning framing outranks a noun mention ("warning: error budget").
  if (/^\s*(warning|caution|risk)\b/i.test(text) && !/\b(blocked|failing|failed|denied)\b/i.test(text))
    return verdict("risk");
  // 4d. Capacity saturation is a risk even with no signal word.
  if (/\b(disk|memory|cpu|usage)\b[^.]*\b(8\d|9\d|100)\s*%/i.test(text)) return verdict("risk");

  // 5. Negation scope: negated blocker/approval is not an open item.
  if (/\b(not|no longer|never|isn't|aren't|wasn't)\s+(blocked|stuck|failing|an error)\b|차단 아님|막힌 것 아님/i.test(text)
      || /\bno\s+(errors?|failures?|blockers?|issues?)\b|오류 없음|문제 없음|이상 없음/i.test(text)
      || /\b(error|failure)\s+rate\b[^.]*\b(zero|0)\b/i.test(text))
    return verdict(/\b(verified|passed|completed|run|check|tests?|zero|0)\b|검증|통과|없음/i.test(text) ? "done" : "note");
  if (/\b(approval|confirm\w*|sign[- ]?off)\b[^.]*\bnot\s+(needed|required)\b|승인 불필요|확인 불필요/i.test(text))
    return verdict("note");

  // 6. Zero-count failures are a clean result ("failed tests: 0 of 412").
  if (/\b(failed|failures?|errors?|blocked)\b[^0-9]{0,40}:\s*0\b/i.test(text) || /\b(failed|failures?|errors?|blocked)\b\D{0,14}\b0\b/i.test(text)
      || /\b0\s+(failed|failures?|errors?|blocked)\b/i.test(text))
    return verdict("done");

  // 7. Config nouns: "timeout setting increased" configures, not fails.
  if (/\btimeout\s+(setting|config\w*|limit|value)\b/i.test(text)
      && !/\b(failed|blocked|denied|expired)\b/i.test(text)) return verdict("note");

  // 8. Past-tense approval + completion is done, not awaiting
  //    ("approved and deployed"); awaiting/needed stays approve (signal order).
  if (doneAt >= 0 && /\b(approved|approval granted|signed off)\b|승인됨/i.test(text)
      && !/\b(awaiting|needed|pending)\b|대기|필요/i.test(text)) return verdict("done");

  if (/\bgreen[- ]?light\b/i.test(text)) return verdict("approve"); // idiom, not 'green'
  for (const s of SIGNALS) if (s.re.test(text)) return verdict(s.kind);
  return verdict("note");
}

export function extractEvidence(line) {
  return {
    links: (line.match(URL_RE) ?? []).map((l) => l.replace(/[.,;:]+$/, "")),
    metrics: [...line.matchAll(METRIC_RE)].map((m) => m[0].trim()),
  };
}

let seq = 0;
export function parseReport(text, source = "pasted report") {
  const items = [], seen = new Set();
  let inFence = false;
  for (const rawLine of String(text).split(/\r?\n/)) {
    if (/^\s*```/.test(rawLine)) { inFence = !inFence; continue; }
    if (inFence) continue; // code/log excerpts are evidence, not decisions
    const line = rawLine.replace(/^[\s>*#-]+/, "").trim();
    if (line.length < 8) continue;
    const key = line.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) continue; // same line repeated by two agents = one decision
    seen.add(key);
    const { kind, severity } = classifyLine(line);
    if (kind === "note" && line.length < 40) continue; // drop fragments
    items.push({
      id: `d${Date.now().toString(36)}-${seq++}`,
      title: line.length > 140 ? line.slice(0, 137) + "…" : line,
      kind,
      severity,
      source,
      evidence: extractEvidence(line),
      status: kind === "done" ? "done" : "open",
      createdAt: new Date().toISOString(),
    });
  }
  // Stable rank: severity desc, original order within severity (Array.sort is stable).
  return items.sort((a, b) => b.severity - a.severity);
}

export function summarize(items) {
  const open = items.filter((i) => i.status === "open");
  return {
    total: items.length,
    open: open.length,
    blocked: open.filter((i) => i.kind === "blocked").length,
    awaitingApproval: open.filter((i) => i.kind === "approve").length,
    decided: items.filter((i) => ["approved", "held", "rejected"].includes(i.status)).length,
    done: items.filter((i) => i.status === "done").length,
    bottleneck: open.length
      ? open.reduce((a, b) => (b.severity > a.severity ? b : a)).kind
      : null,
  };
}

export function toMarkdown(items) {
  const s = summarize(items);
  const lines = [
    `# DecisionDeck export`,
    ``,
    `Open ${s.open} · Blocked ${s.blocked} · Awaiting approval ${s.awaitingApproval} · Decided ${s.decided} · Done ${s.done}`,
    ``,
  ];
  for (const i of items) {
    lines.push(`- [${i.status}] (${i.kind}) ${i.title}`);
    for (const l of i.evidence.links) lines.push(`  - evidence: ${l}`);
  }
  return lines.join("\n");
}
