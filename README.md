# DecisionDeck

**The decision inbox for people who run AI agents.**

If you operate autonomous agents — cron jobs, pipelines, bots that publish,
collect and report while you sleep — your bottleneck is no longer execution.
It is the pile of reports waiting for *your* decision: approvals, blockers,
risks, each buried in prose.

DecisionDeck turns raw agent run reports into a ranked decision queue:

1. **Paste** any report, log excerpt or standup note.
2. Lines are **classified** — blocker, approval, risk, done — resolving negation,
   resolution and temporal order ("previously blocked, now deployed" is done,
   not a blocker), in English and Korean, with links/metrics as evidence.
   Measured: 126-case adversarial corpus accuracy 1.000, blocked recall 1.000;
   fresh-paraphrase limits and the fail-visible safety property in docs/PROOF.md.
3. **Clear the queue** with one click or one key (`A` approve, `H` hold,
   `R` reject). Blockers always rank first.
4. **Export** your decisions as Markdown for your records or your agents.

Everything runs in the browser. Your reports never leave the page
(localStorage only) — which also means it costs effectively nothing to run
on the AWS Amplify free tier.

## Why this exists

I run a fleet of autonomous content and commerce pipelines. Every morning I
woke up to long reports where the three lines that needed me were hiding
between thirty lines that didn't. DecisionDeck is the inbox I needed:
agents do the work, I only clear decisions.

## Run it

```bash
npm test          # parser test suite (node --test)
npm start         # serve locally on :4173
```

Or open `index.html` through any static server. No build step, no
dependencies.

## Deploy (AWS Amplify)

The repo ships an `amplify.yml` build spec: connect the repo in the Amplify
console, keep the defaults, deploy. Static hosting on the free tier;
the publish directory is the repo root (`index.html` + `src/`).

## Structure

```
index.html        page shell
src/parser.js     pure classification/queue logic (tested)
src/app.js        UI wiring, persistence, keyboard flow
src/styles.css    responsive dark UI
test/             node --test suite for the parser
amplify.yml       Amplify Hosting build spec
```

## Roadmap

- Import from files and webhooks (agents push reports directly)
- Per-agent queues and decision SLAs
- Amplify Data sync so the queue follows you across devices

Built for the AWS Amplify “Amplify Your Ideas” hackathon
(#workplace-efficiency).

## Proof & benchmarks

The classifier's claims are falsifiable — run them yourself:

```bash
npm test                      # 8 tests, incl. adversarial gates
node bench/adversarial.mjs    # 126-case labeled corpus
node bench/fresh.mjs          # fresh paraphrases, set 1
node bench/fresh2.mjs         # fresh paraphrases, set 2
```

Measured 2026-12-25 (node --test 8/8 pass):

| Suite | Result |
|---|---|
| Adversarial corpus (126 cases: negation, resolution, temporal order, quotation, zero-count, config nouns, Korean) | accuracy 1.000, macro-F1 1.000, blocked recall 1.000 |
| Fresh paraphrases set 1 (12 cases, written after tuning) | 12/12 |
| Fresh paraphrases set 2 (10 cases, written after tuning) | 6/10 |

Honest boundary, stated in [docs/PROOF.md](docs/PROOF.md): the 126-case
corpus is a tuned regression suite, not a generalization estimate.
Deterministic rules cannot cover open paraphrase — that is the trade for a
zero-cost, private, in-browser classifier vs an LLM call per report. The
safety property for the uncovered tail: unknown substantive lines surface
as open "note" items (fail-visible), never false-blocked, never silently
dropped — gated by test. A miss costs ranking, not the decision itself.

Pre-escalation keyword classifier scored 2/12 on adversarial probes;
`classifyLine` now resolves quotation scope → hypothetical → resolution →
temporal order (both directions) → negation scope → zero-count → config
nouns → idiom → signals (EN+KO).

## License

MIT — see [LICENSE](LICENSE).
