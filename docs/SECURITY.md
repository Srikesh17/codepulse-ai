# CodePulse AI — Security Audit & Defense Architecture

This document outlines the security controls, authentication mechanisms, and vulnerability mitigation strategies implemented across CodePulse AI.

---

## 1. Authentication & Session Management

- **Password Hashing:** Passwords are salt-hashed using `bcryptjs` with 12 rounds. Hashes are never exposed in API responses or client logs.
- **JWT Protection:** Signed with high-entropy 256-bit secrets. Transmitted via secure, `HttpOnly`, `SameSite` cookies with short-lived expirations.
- **CSRF Defense:** Mutation endpoints enforce CSRF token verification and header origin matching.
- **CORS Allowlist:** Explicit origins configured (`CLIENT_ORIGIN`, verified Vercel production domains). Untrusted cross-origin requests are rejected with a CORS error.
- **Brute-Force Rate Limiting:** Login routes are rate-limited to 30 attempts per 15 minutes.

---

## 2. Authorization & Data Isolation (IDOR Defense)

All private resources enforce server-side user ownership validation:
- **Practice Sessions & Drafts:** Verified against `req.user.id`. Requests for other users' sessions return `403 Forbidden`.
- **Code Execution:** Students can only execute code inside sessions they own.
- **AI Tutor History:** Scoped strictly to the authenticated student's session.
- **Revision Schedules & Attempts:** Scoped to `req.user.id`.
- **Administrative Endpoints:** Protected by `admin.middleware.js` requiring `role === 'admin'` or `@codepulse.ai` domain. Ordinary students receive `403 Forbidden`.

---

## 3. Code Execution Sandbox Isolation

- Untrusted student code is never executed directly inside the Node.js server.
- Code execution is routed to isolated sandbox environments (Judge0 API or sandboxed local Python process) with:
  - CPU limit: 2 seconds.
  - Wall-clock limit: 5 seconds.
  - Memory limit: 128 MB.
  - Network access disabled.
  - System file write access disabled.
  - Hidden unit test inputs and expected outputs are evaluated in the sandbox and never exposed to the client.

---

## 4. API & Data Protection

- **Parameterized PostgreSQL Queries:** All database interactions use parameter markers (`$1`, `$2`), eliminating SQL injection risks.
- **Input Validation:** Strict Zod schema validation on every API request.
- **Helmet Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`.
- **Content Security Policy:** Configured to permit Monaco Editor web workers (`worker-src 'self' blob:`) while disallowing untrusted scripts.
- **CSV Formula Injection Sanitization:** Exported CSV files sanitize leading `=`, `+`, `-`, `@`, `\t`, `\r` characters to prevent spreadsheet exploitation.
- **Safe Error Responses:** Server stack traces and raw database errors are suppressed in production.
