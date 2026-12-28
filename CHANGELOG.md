# Changelog

## 4.6.0 — Round 3 readiness and project portability
- Added a `main.py` convenience entry point and updated `run.bat` to launch it.
- Added validated project JSON import and versioned v4.6 browser storage with backward-compatible reads.
- Added OCR language configuration and health reporting for OCR availability/language.
- Docker image includes English, Hindi, and Gujarati Tesseract language packs.
- Strengthened semantic AI output validation with text-size bounds.
- Updated judge deployment to remove the Basic Auth login wall while retaining HTTPS, private container networking, and container hardening.
- Fixed uploaded-document removal so the labelled extracted source block is removed along with its metadata.
- Updated sample project to include a deliberate access-rule conflict for demonstrating contradiction review.
- Added backend tests for OCR language configuration, OCR capability health metadata, and semantic payload size validation.

## 4.5.1 — Round 3 QA and BriefReady alignment
- Improved requirement classification and conservative contradiction detection.
- Added semantic response schema validation and clearer provider errors.
- Expanded workspace persistence and prompt assembly with reviewed decisions and acceptance criteria.

## 4.5.0 — Hackathon final hardening
- Added optional semantic AI analysis, multi-file ingestion with Tesseract OCR, interactive requirement workspace, and Docker + Caddy deployment baseline.

### Semantic-analysis control recovery fix
- Centralized semantic-analysis button state in `setSemanticBusy()`.
- Analysis, re-analysis, and semantic-analysis controls are now restored together from the semantic request `finally` cleanup on success or provider failure.
- Added a UI regression check to prevent the controls from remaining disabled after semantic analysis.
