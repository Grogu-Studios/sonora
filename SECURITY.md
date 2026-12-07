# Security Policy — SONORA Guardian Protocol

## Security Architecture Summary

SONORA follows the **Hybrid Privacy Architecture (Local by Default)**:

- **Local-First Storage**: Explorer callsigns, Explorer IDs, avatars, verified listening history, Listening Intelligence signals, achievements, and station reports are stored locally in browser `IndexedDB` (`sonora_explorer_db_v1`). Lightweight preferences are stored in `localStorage`.
- **Unencrypted Storage Disclosure**: Browser-local storage (`IndexedDB` / `localStorage`) is **not** encrypted at rest. Explorers are advised to use pseudonyms and never store passwords or sensitive personal information.
- **Untrusted External Radio Content**: All Radio Browser API fields and stream URLs are sanitized and validated via `src/core/guardian/security.ts`. Dangerous URL schemes (`javascript:`, `data:`, `vbscript:`, `file:`), embedded credentials, and loopback/private network SSRF ranges are rejected.
- **No Broadcaster Leakage**: External links use `rel="noopener noreferrer"` and `referrerPolicy="no-referrer"`, paired with `<meta name="referrer" content="no-referrer">`. Explorer identity data is never sent to broadcasters.
- **Content Security Policy**: Production builds tighten `script-src` to `'self'` and `font-src` to `'self'` (with self-hosted SIL OFL-1.1 `Manrope` and `DM Mono` fonts and zero external Google Fonts requests), alongside `object-src 'none'`, `base-uri 'self'`, and `form-action 'self'`.
- **Zero Unnecessary Browser Permissions**: SONORA does not request camera, microphone, or GPS geolocation permissions.

---

## Reporting a Vulnerability

If you discover a security vulnerability or privacy regression in SONORA:

1. **Do not** disclose the vulnerability in a public GitHub issue before maintainers have had a chance to review it.
2. Report privately via GitHub Security Advisories (once the public repository is live) or directly to **GROGU STUDIOS** maintainers with:
   - Affected file(s) or component(s)
   - Clear reproduction steps or proof of concept
   - Expected vs. observed impact
   - Suggested remediation (if known)

We aim to acknowledge reports promptly and coordinate a fix before public disclosure.

---

## Deployment Hardening & Cloudflare Pages Headers

Because SONORA is a static client-side application, HTTP response headers are bundled in [`public/_headers`](public/_headers) (copied automatically to `dist/_headers` for Cloudflare Pages). Operators hosting on another reverse proxy or CDN should enforce the same headers:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- HTTP `Content-Security-Policy` header adding `frame-ancestors 'none'` (which cannot be enforced via `<meta>` CSP alone)
