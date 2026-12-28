# PromptBridge 4.6 — Test Report

## Verification performed in the supplied project workspace

| Check | Result |
|---|---:|
| `python -m pytest -q` | **46 / 46 PASSED** |
| `node --check static/app.js` | **PASSED** |
| `node tests/test_ui.cjs` | **PASSED** |
| `python -m py_compile main.py server.py` | **PASSED** |

### Backend regression coverage
The 46 automated backend tests cover local analysis and evidence, missing specifications, vague language, contradictory rules, Unicode/Gujarati mixed input, upload size and file validation, TXT/DOCX/PDF extraction paths, mocked OCR paths, OCR language forwarding, health/capability metadata, provider host restrictions, semantic response schema and size validation, provider error handling, security headers, and static path confinement.

### UI checks
The static UI test checks unique element IDs, required workflow controls and panels, preserved visual theme tokens, required privacy acknowledgement, required PromptBridge workflow strings, JSON import controls, versioned workspace persistence, and JavaScript syntax parsing.

### Important verification limits
- **Live external AI provider calls:** Not executed because a real provider API key/account and network access are user-specific. The automated tests cover validation and mocked error paths, not provider uptime or model accuracy.
- **Real OCR recognition:** In addition to mocked adapter tests, live local smoke tests used the installed Tesseract 5.5.0 runtime to extract text from both a generated English PNG and a generated scanned PDF successfully. A representative scanned PDF and Gujarati/Hindi OCR still need to be tested on the final deployment. The health endpoint reports whether the OCR runtime is available.
- **Docker build and live Caddy TLS:** Not executed in this environment. Deployment files were reviewed statically; build and public DNS/TLS verification remain deployment steps.
- **Local HTTP smoke test:** The server returned HTTP 200 for the home page and health endpoint; the local analysis endpoint returned a possible contradiction for a conflicting sample requirement.
- **Real browser interaction:** Static UI checks and JavaScript syntax passed. A full interactive browser automation run was not available in this environment.

Do not describe the unperformed live checks as passed. Before submission, run the live provider test, real OCR test, fresh-browser workflow, and public URL test on the actual deployment.
