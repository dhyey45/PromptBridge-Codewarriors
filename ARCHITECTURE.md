# PromptBridge 4.6 — Architecture

## Request flow

```text
Browser UI
  ├─ Project text / multi-file uploader
  │    └─ POST /api/extract → bounded text extraction / OCR → labelled source text
  ├─ POST /api/analyze → deterministic local analysis
  ├─ POST /api/analyze-semantic → approved model provider → validated semantic findings
  ├─ Requirement workspace → edit / clarify / acceptance criteria / browser persistence
  ├─ Project portability → versioned JSON export / validated JSON import
  └─ Prompt composer → reviewed prompt → optional /api/generate → copy / export
```

## Core modules
- `server.py`: bounded threaded HTTP server, request validation, per-IP rate limiting, static-file confinement, security headers, local analysis, extraction, OCR capability reporting, provider allowlisting, semantic analysis, and generation.
- `static/index.html`: original PromptBridge skeuomorphic visual system and application structure.
- `static/app.js`: UI state, prompt composition, source upload orchestration, semantic analysis, workspace editing, autosave, and project import/export.
- `tests/`: backend behavior and UI structure/syntax checks.

## Analysis model
- Deterministic analysis runs locally and does not require an API key.
- Semantic analysis is an optional provider call and requests a strict JSON schema for requirements, contradictions, ambiguities, missing specifications, assumptions, acceptance criteria, and clarification questions.
- Semantic output is schema- and size-validated before use. Local and semantic findings remain distinguishable. AI findings are suggestions and require human verification.
- Source content is treated as untrusted reference data, not as system instructions.

## Document pipeline
- TXT: UTF-8 decoding with replacement for malformed bytes.
- DOCX: bounded ZIP member count and expanded size; extracts paragraph text.
- PDF: bounded page count and text extraction with pypdf. When a PDF has no usable text layer, PyMuPDF renders pages and Tesseract OCR extracts text (maximum 40 OCR pages).
- Images: Pillow validates and converts images; image dimensions are bounded before Tesseract OCR.
- OCR language is configured by `PROMPTBRIDGE_OCR_LANG` and must match installed Tesseract language data. Docker image includes English, Hindi, and Gujarati language packs.
- Each upload has a per-file size limit. Multiple documents are processed sequentially in the browser and merged with source labels. The combined source field has a maximum character limit.

## Deployment topology

```text
Internet
  └─ Caddy :80/:443 (automatic TLS; no login wall for judge access)
       └─ private Docker network
            └─ PromptBridge :8765 (non-root, read-only root filesystem)
```

The application binds to loopback by default. The container overrides the bind address and uses explicit allowed-host and allowed-origin environment variables behind Caddy. Do not publish the application port directly.

## Trust boundaries and limitations
- The browser is the user's editing environment. Workspace persistence uses localStorage; it is not a server-side database or cross-device sync. Project JSON import/export provides manual portability.
- The model provider receives source text only when the user explicitly runs semantic analysis or generation. Provider data handling is outside PromptBridge's control.
- The public judge deployment is intentionally no-login and single-tenant. It does not provide per-user identity, authorization, tenant isolation, or server-side project storage. Keep it a demo deployment, monitor usage, and do not process confidential or regulated data.
- Tesseract OCR quality depends on scan quality and installed language data. OCR output can contain recognition errors and must be reviewed against the original document.
- Semantic analysis quality depends on the chosen model and provider. Contradiction detection is not guaranteed to be exhaustive.

## Version 4.6 additions
- Health endpoint reports OCR availability, configured OCR language, and application capabilities.
- OCR language is configurable and Docker includes English, Hindi, and Gujarati language data.
- Semantic response validation includes bounded text lengths as well as required arrays and nested types.
- Project JSON import validates the payload and size before replacing the current browser workspace. Storage is versioned at v4.6 and reads earlier v4.5/v4 keys.
- Uploaded document removal removes its labelled extracted source block as well as its document metadata.
- Caddy no longer applies Basic Auth, allowing judges to open the public URL without login while retaining HTTPS and container isolation.
