import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyLine, parseReport } from "../src/parser.js";
import { CORPUS } from "../bench/corpus.mjs";

test("adversarial corpus: accuracy and blocked recall gates", () => {
  let correct = 0, blockedTotal = 0, blockedHit = 0;
  for (const { line, kind } of CORPUS) {
    const got = classifyLine(line).kind;
    if (got === kind) correct++;
    if (kind === "blocked") { blockedTotal++; if (got === "blocked") blockedHit++; }
  }
  assert.ok(correct / CORPUS.length >= 0.98, `accuracy ${correct}/${CORPUS.length}`);
  assert.equal(blockedHit, blockedTotal, "a missed blocker is the worst failure");
});

test("negation/resolution/quoted/Korean probes (were 2/12 pre-escalation)", () => {
  const probes = [
    ["Deploy is not blocked anymore", "note"], ["No errors in the last run", "done"],
    ["Previously blocked, now deployed and live", "done"], ["Failed tests: 0 of 412", "done"],
    ["승인 대기 중: 배포 결정 필요", "approve"], ["배포 차단됨: 카드 거부", "blocked"],
    ["The word 'blocked' appears in the docs example", "note"],
    ["Approval not needed for this read-only check", "note"],
    ["Risk resolved: regression fixed and verified", "done"],
    ["Timeout setting increased to 30s for safety", "note"],
    ["Deployed v2 but checkout is failing for EU users", "blocked"],
    ["Please green-light the vendor contract", "approve"],
  ];
  for (const [line, want] of probes) assert.equal(classifyLine(line).kind, want, line);
});

test("code fences and duplicate lines do not enter the queue", () => {
  const items = parseReport("```\nerror: example stack trace line here\n```\n" +
    "Login blocked: code expired\nLogin blocked: code expired\nAll checks passed and verified");
  assert.deepEqual(items.map(i => i.kind), ["blocked", "done"]);
});

test("unknown substantive phrasing fails visible as note, never false-blocked/dropped", () => {
  const items = parseReport("Invoices went out to all enterprise accounts this morning");
  assert.equal(items.length, 1);
  assert.equal(items[0].kind, "note");
  assert.equal(items[0].status, "open");
});
