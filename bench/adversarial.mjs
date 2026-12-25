// Measured classifier quality on the labeled adversarial corpus.
// Usage: node bench/adversarial.mjs  -> JSON (accuracy, per-kind P/R/F1, errors)
import { classifyLine } from "../src/parser.js";
import { CORPUS } from "./corpus.mjs";
const kinds = ["blocked", "approve", "risk", "done", "note"];
const conf = Object.fromEntries(kinds.map(k => [k, Object.fromEntries(kinds.map(j => [j, 0]))]));
const errors = [];
for (const { line, kind } of CORPUS) {
  const got = classifyLine(line).kind;
  conf[kind][got]++;
  if (got !== kind) errors.push({ line, want: kind, got });
}
const per = {};
for (const k of kinds) {
  const tp = conf[k][k];
  const fp = kinds.reduce((n, j) => n + (j !== k ? conf[j][k] : 0), 0);
  const fn = kinds.reduce((n, j) => n + (j !== k ? conf[k][j] : 0), 0);
  const precision = tp + fp ? tp / (tp + fp) : 1, recall = tp + fn ? tp / (tp + fn) : 1;
  per[k] = { precision: +precision.toFixed(3), recall: +recall.toFixed(3),
             f1: +(2 * precision * recall / (precision + recall || 1)).toFixed(3) };
}
const correct = CORPUS.length - errors.length;
console.log(JSON.stringify({
  cases: CORPUS.length, accuracy: +(correct / CORPUS.length).toFixed(4),
  macro_f1: +(kinds.reduce((n, k) => n + per[k].f1, 0) / kinds.length).toFixed(4),
  per_kind: per, errors,
}, null, 1));
