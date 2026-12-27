# Twiggy Genie Evaluation Report

- Run environment: **LIVE**
- Intents file: `intents.json`
- Intents tested: **40**

## Required metrics

1. **Task success (strict verified):** 24/40 (60.0%).
2. **Constraint violations / failed checks:** 4.
3. **Average tool calls:** Unavailable (no explicit trace in /chat response).
4. **Average end-to-end latency:** 13.255 s (includes failed attempts). Agent-only average: 12.066 s.
5. **Estimated model cost:** Unavailable (usage metadata and/or explicit token pricing missing).

## Outcome breakdown

- Agent responses: 28/40
- Execution errors: 12
- PASS: 24
- FAIL: 4
- ERROR: 12

## Interpretation

PASS means all expected behaviours matched the assistant reply. FAIL means at least one expected behaviour was missing, contradicted, or unsupported by the evaluator. HTTP/API errors are ERROR. REVIEW is not used.

Tool calls and cost are intentionally reported as unavailable rather than guessed when the API does not expose execution traces or token usage. To calculate cost, set `TWIGGY_INPUT_PRICE_PER_MILLION_USD` and `TWIGGY_OUTPUT_PRICE_PER_MILLION_USD` to the deployed model's actual rates.

## Per-intent results

| Intent | Status | Latency (s) | Failed checks |
|---:|---|---:|---:|
| 1 | ERROR | 31.643 | 0 |
| 2 | FAIL | 19.657 | 1 |
| 3 | PASS | 6.857 | 0 |
| 4 | PASS | 19.35 | 0 |
| 5 | ERROR | 21.496 | 0 |
| 6 | ERROR | 6.767 | 0 |
| 7 | ERROR | 4.708 | 0 |
| 8 | ERROR | 4.505 | 0 |
| 9 | PASS | 9.154 | 0 |
| 10 | PASS | 7.842 | 0 |
| 11 | PASS | 3.684 | 0 |
| 12 | PASS | 5.12 | 0 |
| 13 | ERROR | 9.012 | 0 |
| 14 | ERROR | 14.076 | 0 |
| 15 | ERROR | 12.406 | 0 |
| 16 | PASS | 17.546 | 0 |
| 17 | PASS | 15.566 | 0 |
| 18 | PASS | 4.399 | 0 |
| 19 | PASS | 9.113 | 0 |
| 20 | PASS | 24.373 | 0 |
| 21 | PASS | 23.649 | 0 |
| 22 | FAIL | 15.154 | 1 |
| 23 | PASS | 29.484 | 0 |
| 24 | PASS | 14.541 | 0 |
| 25 | PASS | 5.733 | 0 |
| 26 | PASS | 8.087 | 0 |
| 27 | PASS | 23.447 | 0 |
| 28 | PASS | 9.729 | 0 |
| 29 | FAIL | 11.261 | 1 |
| 30 | PASS | 8.089 | 0 |
| 31 | PASS | 12.186 | 0 |
| 32 | ERROR | 4.914 | 0 |
| 33 | PASS | 12.084 | 0 |
| 34 | PASS | 27.441 | 0 |
| 35 | ERROR | 8.806 | 0 |
| 36 | FAIL | 24.575 | 1 |
| 37 | PASS | 28.363 | 0 |
| 38 | ERROR | 9.113 | 0 |
| 39 | PASS | 1.884 | 0 |
| 40 | ERROR | 4.406 | 0 |
