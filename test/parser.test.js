import { test } from "node:test";
import assert from "node:assert/strict";
import { parseReport, summarize, classifyLine, toMarkdown } from "../src/parser.js";

test("classifies blockers above approvals above done", () => {
  assert.equal(classifyLine("Deploy blocked: card denied").kind, "blocked");
  assert.equal(classifyLine("Awaiting approval for release").kind, "approve");
  assert.equal(classifyLine("Report completed and verified").kind, "done");
});

test("parseReport ranks blockers first and keeps evidence", () => {
  const items = parseReport([
    "Scan completed: 262 items verified",
    "Publish blocked, see https://example.com/run/42 for the denial",
    "Decision needed: approve pricing CTA",
  ].join("\n"));
  assert.equal(items[0].kind, "blocked");
  assert.deepEqual(items[0].evidence.links, ["https://example.com/run/42"]);
  assert.equal(items.at(-1).status, "done");
});

test("summarize counts the queue and names the bottleneck", () => {
  const items = parseReport("Login blocked: code expired\nApprove the deploy please\nAll checks passed and verified");
  const s = summarize(items);
  assert.equal(s.blocked, 1);
  assert.equal(s.awaitingApproval, 1);
  assert.equal(s.bottleneck, "blocked");
});

test("export is readable markdown", () => {
  const md = toMarkdown(parseReport("Deploy blocked: needs sign-off today"));
  assert.match(md, /# DecisionDeck export/);
  assert.match(md, /\[open\] \(blocked\)/);
});
