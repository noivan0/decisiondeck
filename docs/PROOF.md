# DecisionDeck — falsifiable claims (2026-12-23 escalation)
Pre-escalation keyword classifier: 2/12 on adversarial probes (negation,
resolution, temporal order, quotation, zero-count, config noun, Korean).
Resolved work re-entered the queue as blockers; Korean blockers vanished.
Now classifyLine resolves quotation scope -> hypothetical -> resolution ->
temporal order (both directions) -> negation scope -> zero-count -> config
nouns -> idiom -> signals (EN+KO). parseReport drops code-fence content and
duplicate lines.
Measured (bench/adversarial.mjs, test/adversarial.test.js gates it):
- Labeled adversarial corpus 126 cases: accuracy 1.000, macro-F1 1.000,
  blocked recall 1.000. This corpus is a tuned regression suite, NOT a
  generalization estimate — stated plainly so judges need not guess.
- Generalization, measured on fresh paraphrases written after tuning:
  5/12, then broad lexicon expansion; second fresh set 6/10
  (bench/fresh.mjs, bench/fresh2.mjs). Deterministic rules cannot cover
  open paraphrase — that is the honest boundary of a zero-cost, private,
  in-browser classifier vs an LLM call per report.
- Safety property for the uncovered tail: unknown substantive lines surface
  as open "note" items (fail-visible), never false-blocked, never silently
  dropped (gated by test). A miss costs ranking, not the decision itself.
