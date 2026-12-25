// Fresh phrasings written after tuning stopped; measured once, reported as-is
// in docs/PROOF.md. Not a gate — a generalization estimate.
import { classifyLine } from "../src/parser.js";
const cases = [
  ["Queue depth climbing, consumers lagging behind", "risk"],
  ["Hotfix is in prod, monitoring looks calm", "done"],
  ["Need a human to OK the refund batch", "approve"],
  ["SSO redirect loop prevents anyone logging in", "blocked"],
  ["Weekly digest sent to 1,204 subscribers", "done"],
  ["Nothing requires attention this cycle", "note"],
  ["백업 작업이 두 번 연속 실패했습니다", "blocked"],
  ["신규 가격 정책 승인 부탁드립니다", "approve"],
  ["서버 응답 속도가 느려지고 있어 주의 필요", "risk"],
  ["점검 완료, 특이사항 없습니다", "done"],
  ["The export job keeps dying on large files", "blocked"],
  ["Canary looks healthy at 5 percent traffic", "done"],
];
let ok = 0; const misses = [];
for (const [line, want] of cases) {
  const got = classifyLine(line).kind;
  if (got === want) ok++; else misses.push({ line, want, got });
}
console.log(JSON.stringify({ cases: cases.length, correct: ok, misses }, null, 1));
