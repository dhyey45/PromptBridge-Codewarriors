# PromptBridge Security Notes

## Implemented controls
- Request body, upload, source-text, document expansion, PDF page, OCR render, image pixel, and provider response limits.
- DOCX ZIP member and expanded-size limits; PDF encryption and page-count checks.
- Provider HTTPS host allowlist, port restriction, DNS public-address validation, and disabled redirects to reduce SSRF and credential-forwarding risk.
- Per-IP request rate limiting and bounded concurrent request workers.
- Provider API keys are not written to project JSON or browser localStorage; the UI clears the key field after provider calls.
- Files are parsed in memory and are not persisted to the application filesystem.
- Security headers, static-file path confinement, sanitized provider error messages, and no request-body/query-string logging.
- Docker runs as a non-root user with read-only root filesystem, dropped capabilities, `no-new-privileges`, tmpfs `/tmp`, and an internal application network.
- Caddy terminates HTTPS and forwards to the private application network.

## Judge access configuration
The supplied Caddy configuration intentionally has no Basic Auth or sign-in wall, matching the hackathon instruction that judges must be able to open and test the project directly. This means the deployment is a public, single-tenant demonstration. Use a dedicated host, keep the app behind Caddy, retain rate limits, monitor traffic, and take the deployment offline after judging if it is no longer needed.

## Limitations
The application does not provide per-user authentication/authorization, tenant isolation, server-side project persistence, CSRF protections for an authenticated multi-user model, formal audit logging, encrypted document storage, backup/restore for server-side records, dependency scanning, or independent penetration testing. Do not present this as a certified multi-tenant SaaS and do not use it for regulated or highly sensitive data without a separate security review.
