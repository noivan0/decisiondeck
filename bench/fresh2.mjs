// Second fresh set, written after lexicon expansion; measured once.
import { classifyLine } from "../src/parser.js";
const cases = [
  ["Invoices went out to all enterprise accounts", "done"],
  ["Search returns empty results for every query", "blocked"],
  ["Please green-light the vendor contract", "approve"],
  ["Latency p95 doubled since the last release", "risk"],
  ["Backups verified restorable this morning", "done"],
  ["Routine housekeeping, nothing to report", "note"],
  ["결제 승인이 계속 거절되고 있습니다", "blocked"],
  ["신규 기능 출시 완료했습니다", "done"],
  ["담당자 확인 후 진행 부탁드립니다", "approve"],
  ["트래픽 급증으로 서버 부하 주의", "risk"],
];
let ok = 0; const misses = [];
for (const [line, want] of cases) {
  const got = classifyLine(line).kind;
  if (got === want) ok++; else misses.push({ line, want, got });
}
console.log(JSON.stringify({ cases: cases.length, correct: ok, misses }, null, 1));
