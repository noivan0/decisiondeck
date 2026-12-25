# Keep-alive design — DecisionDeck on AWS Amplify (2026-12-22)
## Facts
- DecisionDeck is static (index.html + src/, localStorage only): no backend, no DB.
- Risk (SYNERGY_AND_SPIKE.md): Amplify Gen 3 Basic *backend* pauses after 7 days
  idle; ship gate requires a live public URL during judging (~2027-01-18..02-22).
- Static Hosting does not pause the same way, but a dead/cold URL at ship-gate
  check time is still a fail. Design for the worst case, cost $0.
## Design
1. **Ping**: daily GET of the live URL (HEAD is enough; GET also warms CDN).
   Any 200 = alive; log status + latency to a dated file.
2. **Cadence**: every 24h from deploy until judging ends (2027-02-23), well
   inside the 7-day idle window even if 5 consecutive pings fail.
3. **Runner**: existing cron infra (no new paid service). Job body:
   `curl -s -o /dev/null -w '%{http_code} %{time_total}' <LIVE_URL>` append to log;
   non-200 twice in a row -> alert in the morning report, redeploy from repo.
4. **Redeploy path**: repo is the source of truth (`amplify.yml`); a paused or
   broken app is restored by redeploying, state is client-side so nothing is lost.
5. **Free-tier guard**: 1 req/day is negligible vs 1M CDN requests/mo; no
   connected billable resources (Bedrock/S3/Route 53) per capital-zero rule.
## Gate checklist (deploy day)
- [ ] Live URL returns 200 from a clean network; ship-gate format confirmed
- [ ] Keep-alive cron created with the real URL; first ping logged
- [ ] Failure alert path tested once (ping a bad path, see the alert)
- [ ] Cron removed after winners announced
