# PromptBridge 4.6

**AI Instruction Engineering Platform** — source-aware, output-driven, prompt-first.

PromptBridge turns rough ideas and source documents into reviewed project briefs and structured prompts. Version 4.6 preserves the existing skeuomorphic visual identity while hardening semantic-response validation, OCR language configuration, project portability, no-login judge access, and deployment documentation.

## What is included

### Round 2 commitments
1. **Semantic AI requirement analysis** — optional provider-backed identification of requirements, contradictions, ambiguities, missing specifications, assumptions, acceptance criteria, and clarification questions. Deterministic local analysis is returned alongside AI findings. Findings are evidence-led suggestions and require human review.
2. **OCR and multi-document ingestion** — multi-file upload for TXT, PDF, DOCX, PNG, JPG/JPEG, WEBP, TIF/TIFF, and BMP. Selectable-text PDFs use text extraction; scanned PDFs and images use Tesseract OCR. Page markers are retained where available. OCR language is configurable through `PROMPTBRIDGE_OCR_LANG` when the corresponding Tesseract language packs are installed.
3. **Interactive requirement workspace** — edit requirements and brief sections, answer clarification questions, set acceptance criteria, track unresolved information, save in browser storage, export the complete project JSON, and import a previously exported project JSON.

### Product and reliability improvements
- Guided workflow with sample project, local analysis, semantic review, structured brief, checklist, prompt preview, and exports.
- Prompt assembly includes reviewed requirements, clarification answers, acceptance criteria, unresolved decisions, source material, and possible conflicts.
- Stale-analysis detection when project inputs change.
- Versioned browser storage with compatibility reads for earlier workspace versions.
- Provider output schema and text-size validation; clearer API-key, permission, quota, timeout, and connection errors.
- API key is not included in project exports or browser workspace storage; the UI clears the key field after provider requests.
- Health endpoint reports OCR availability, configured OCR language, and supported capabilities.
- Docker + Caddy deployment baseline with HTTPS, non-root app container, read-only filesystem, reduced capabilities, health checks, and **no login wall**, as required for direct judge access.

## Requirements
- Python 3.10+ (Python 3.12 recommended).
- Install Python packages from `requirements.txt`.
- Tesseract OCR installed and available on PATH for scanned PDFs and image OCR. Windows installer: https://github.com/UB-Mannheim/tesseract/wiki.
- Optional: compatible provider API key and model for semantic AI analysis, AI prompt refinement, and final generation.

OCR defaults to English (`eng`). Docker includes English, Hindi, and Gujarati Tesseract language data. Configure `PROMPTBRIDGE_OCR_LANG=eng`, `hin`, `guj`, or a combination such as `eng+guj` only when those language packs are installed. OCR accuracy depends on scan quality; verify extracted text against the source.

## Run locally on Windows
1. Extract the ZIP.
2. Run `install.bat`.
3. Install Tesseract OCR separately and add its installation folder to PATH if you need OCR.
4. Run `run.bat` (or run `python main.py` from this folder).
5. Open http://127.0.0.1:8765.

Local deterministic analysis and prompt assembly work without an API key. Enter a provider key and model in the optional AI panel only when using semantic analysis or generation. The key is sent to the local backend for that request, is not stored by PromptBridge, and the UI clears the field after the request. The privacy acknowledgement must be checked before sending source/prompt content to an external provider.

## Public judge deployment (no login)
The included Docker + Caddy stack intentionally does not add Basic Auth or a sign-in page, so judges can open the public URL directly. It provides HTTPS termination, HTTP-to-HTTPS handling, a non-root application container, read-only container filesystem, reduced Linux capabilities, health checks, and an internal-only application network.

1. Point a real DNS name to the deployment host and allow inbound TCP ports 80 and 443.
2. Copy `.env.example` to `.env` and set `DOMAIN` to that hostname. Set `PROMPTBRIDGE_OCR_LANG` only to installed language packs.
3. Start the stack:
   ```bash
   docker compose up -d --build
   ```
4. Visit `https://YOUR_DOMAIN`. No account, OTP, or signup is required.
5. Confirm `https://YOUR_DOMAIN/api/health` reports `status: ok` and check the `ocr.available` field before demonstrating OCR.

Do not expose port 8765 directly to the public internet. The application container is reachable through the private Docker network behind Caddy. Because the judge-facing site has no login, retain the per-IP request limit, keep dependencies patched, use a dedicated deployment host, monitor usage, and avoid uploading confidential material. Do not present this single-tenant deployment as a multi-user SaaS.

## API endpoints
- `GET /api/health` — health, OCR availability/language, and capability metadata.
- `POST /api/analyze` — deterministic local requirement analysis. JSON body: `{ "text": "..." }`.
- `POST /api/analyze-semantic` — provider-backed semantic analysis. JSON body includes `text`, `api_key`, `model`, and optional approved `base_url`.
- `POST /api/extract` — upload one file as the raw request body; pass its filename in `X-File-Name`.
- `POST /api/generate` — optional provider-backed prompt refinement or final generation.

Only approved HTTPS model-provider hosts are accepted. Redirects are disabled to reduce SSRF and credential-forwarding risk. Provider requests have timeouts and bounded response sizes. Never enter a provider key on an untrusted deployment.

## Privacy and product scope
- Uploaded files are processed in memory and are not written to the application filesystem.
- Workspace drafts are saved in the user's browser local storage. Export important work; clearing browser data can remove local drafts.
- Project JSON exports include source text and project content. Store exported files carefully.
- Semantic analysis and model generation send the relevant source/prompt text to the selected external provider. Review that provider's data-handling terms before sending confidential documents.
- The no-login judge deployment is a single-tenant demo baseline. It does not provide per-user identity, project isolation, or access-controlled server-side project storage.
- It is not a certified enterprise multi-tenant SaaS. It does not include account lifecycle management, roles, organization isolation, billing, audit-log retention, encrypted document storage, formal server-side project backup/restore, or independent security certification. Do not use it for regulated or highly sensitive data without a separate security review.

## Quality checks
Run from this directory:
```bash
python -m py_compile server.py
python -m pytest -q
node --check static/app.js
node tests/test_ui.cjs
```

See `TEST_REPORT.md`, `ARCHITECTURE.md`, `SECURITY.md`, and `ROUND3_JUDGE_BRIEF.md` for details and verification limitations.
