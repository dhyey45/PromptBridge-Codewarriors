# PromptBridge 4.5 — Upgrade notes

This package upgrades the supplied PromptBridge 4.0 project for the Codewarriors Hackathon 2026 Round-3 final submission.

## Main changes
- Better requirement categories: feature and platform statements are no longer swallowed by broad deliverable matching.
- Conservative possible-contradiction detection with both source statements and a clarification question.
- Stronger semantic AI response validation before results are passed to the interface.
- Clearer provider errors for invalid keys, forbidden requests, missing models, rate limits, timeouts, network failures, and malformed responses.
- Weighted Prompt Readiness completeness score with per-item improvement guidance.
- Visible privacy acknowledgement before optional external AI processing.
- Five-step workflow progress feedback.
- Important fix: reviewed requirements, clarification answers, acceptance criteria, and possible conflicts are included in the final assembled prompt.
- Existing v4 browser workspace data remains readable; new saves use the v4.5 storage key.

## Verification performed
- `python -m py_compile server.py` — passed.
- `python -m unittest discover -s tests -v` — 43 tests passed.
- `node --check static/app.js` and `node --check static/fx.js` — passed.
- `node tests/test_ui.cjs` — passed.
- Local HTTP & browser end-to-end verification run against `http://127.0.0.1:8765` (see `TEST_REPORT.md`).

## Honest limitations
- No live AI provider request was made; it needs your own valid provider API key, model, and internet access.
- Rule-based conflict detection is heuristic. It may miss nuanced contradictions or flag context-dependent statements; review every flag.
- Prompt Readiness measures completeness signals, not factual correctness or guaranteed output quality.
- OCR depends on Tesseract and document quality.
- The supplied deployment remains a single-tenant baseline, not a certified multi-tenant SaaS.

## Run
See `README.md`. On Windows, run `install.bat`, ensure Tesseract is installed if you need OCR, then run `run.bat` and open `http://127.0.0.1:8765`.
