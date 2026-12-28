# PromptBridge 4.6 — Upgrade notes

## Included changes
- Project JSON import with payload validation and a 2 MB import limit.
- Versioned browser storage key `promptbridge.workspace.v4_6`, with reads from v4.5 and v4 legacy keys.
- OCR language setting through `PROMPTBRIDGE_OCR_LANG` and runtime/language-pack availability reporting in `/api/health`.
- Docker includes English, Hindi, and Gujarati Tesseract language data.
- Stronger semantic AI response size/schema validation.
- Public judge deployment without Basic Auth; HTTPS and private Docker network remain configured.
- Document removal now removes the corresponding labelled extracted source text.

## Run locally
1. Extract the ZIP.
2. Run `install.bat`.
3. Install Tesseract on Windows if OCR is needed and add it to PATH.
4. Run `run.bat` and open `http://127.0.0.1:8765`.

## Automated checks performed
- `python -m pytest -q` — 46 tests passed.
- `node --check static/app.js` — passed.
- `node tests/test_ui.cjs` — passed.

Live provider, real OCR, Docker/TLS, and full browser tests still require the actual user's credentials and deployment environment. See `TEST_REPORT.md`.
