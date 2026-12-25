// Labeled adversarial corpus: plain signals x subjects, plus the transforms
// that break keyword classifiers (negation, resolution, temporal order,
// quotation, hypothetical, zero-count, config noun, Korean, past approval).
const S = ["deploy", "login flow", "pricing page", "nightly pipeline", "upload job", "search index"];
const plain = [
  ...S.map(s => [`${s} blocked: credential denied by provider`, "blocked"]),
  ...S.map(s => [`${s} failed with a timeout after 30s`, "blocked"]),
  ...S.map(s => [`awaiting approval for the ${s} release`, "approve"]),
  ...S.map(s => [`decision needed: approve the ${s} change today`, "approve"]),
  ...S.map(s => [`risk warning: ${s} regression in latency`, "risk"]),
  ...S.map(s => [`${s} completed and verified in production`, "done"]),
  ...S.map(s => [`${s} shipped and live for all users`, "done"]),
];
const adversarial = [
  ...S.map(s => [`${s} is not blocked anymore`, "note"]),
  ...S.map(s => [`no errors in the ${s} run`, "done"]),
  ...S.map(s => [`previously blocked, ${s} now deployed and live`, "done"]),
  ...S.map(s => [`${s} error resolved after the credential rotation`, "done"]),
  ...S.map(s => [`failed tests for ${s}: 0 of 412`, "done"]),
  ...S.map(s => [`if the ${s} fails, page the operator`, "note"]),
  ...S.map(s => [`approval not needed for the read-only ${s} check`, "note"]),
  ...S.map(s => [`the word 'blocked' appears in the ${s} docs example`, "note"]),
  ...S.map(s => [`timeout setting increased for the ${s} client`, "note"]),
  ...S.map(s => [`${s} approved and deployed to production`, "done"]),
  ...S.map(s => [`${s} still failing after two retries`, "blocked"]),
  ...S.map(s => [`${s} unresolved: error persists on line 3`, "blocked"]),
  ["승인 대기 중: 배포 결정 필요", "approve"],
  ["배포 차단됨: 카드 거부", "blocked"],
  ["야간 파이프라인 실패: 인증 만료", "blocked"],
  ["검색 인덱스 완료, 검증됨", "done"],
  ["오류 없음: 야간 실행 이상 없음", "done"],
  ["위험 경고: 지연 시간 성능 저하", "risk"],
  ["승인 불필요: 읽기 전용 점검", "note"],
  ["문제 해결됨: 게이트웨이 복구됨", "done"],
  ["error rate dropped to zero, all verified", "done"],
  ["risk resolved: regression fixed and verified", "done"],
  ["deploy blocked, approval denied at the gate", "blocked"],
  ["tests passed but the release is blocked on signing", "blocked"],
];
export const CORPUS = [...plain, ...adversarial].map(([line, kind]) => ({ line, kind }));
