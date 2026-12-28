# PromptBridge 4.6 — Round 3 Judge Brief

## What the product does
PromptBridge helps users turn rough project ideas and source documents into an evidence-led, human-reviewed project brief and a structured prompt. Its central principle is: clarify the requirements before asking an AI system to build or produce something.

## Three Round 2 commitments
1. **Semantic AI requirement analysis:** Optional semantic AI identifies complex requirements, possible contradictions, ambiguities, missing specifications, assumptions, acceptance criteria, and clarification questions. Deterministic local analysis remains available without an API key. AI findings require human review.
2. **OCR and multi-document processing:** Multiple TXT, PDF, DOCX, and image files can be uploaded in one selection. Scanned PDFs and images use Tesseract OCR when the OCR runtime and matching language pack are installed. Source labels and page markers are retained where available.
3. **Interactive requirement workspace:** Users can review/edit requirements, answer clarification questions, set acceptance criteria, track unresolved decisions, autosave in browser storage, export a project JSON, and import a previously exported project JSON.

## How judges can test it
1. Open the public website directly. No account, signup, OTP, or shared password is required.
2. Click **Try sample project** to load a demonstration project containing a deliberate access-rule conflict and incomplete project details.
3. Run local analysis and review the quoted evidence, possible conflict, vague wording, missing fields, and clarification questions.
4. If provider credentials are available, check the privacy acknowledgement, enter a provider API key/model, and run semantic analysis. The key is not saved in the project workspace.
5. Upload a selectable-text PDF or DOCX. For scanned PDFs/images, first confirm the health endpoint reports `ocr.available: true`, then test actual OCR with a representative document.
6. Edit requirements, answer clarification questions, add acceptance criteria, and inspect unresolved decisions.
7. Refresh the browser to verify local workspace persistence. Export the project JSON and import it to verify portability.
8. Review the assembled prompt, copy/download/print it, and optionally test AI refinement/final generation with valid provider credentials.

## Verification status and limitations
- Automated backend suite: 46 tests passed in the development workspace.
- Static UI and JavaScript syntax checks: passed.
- Live provider calls, real Tesseract OCR recognition, Docker build/TLS, and full browser automation were not executed in the development environment. They must be checked on the final host and must not be represented as already verified.
- OCR recognition can contain errors; verify extracted text against the original.
- AI analysis is not guaranteed to be exhaustive or correct. Review evidence and confirm decisions manually.
- Workspace persistence is browser-local, not cross-device or server-side storage.
- Public judge deployment is a no-login single-tenant demo, not a multi-user SaaS or certified production service.
