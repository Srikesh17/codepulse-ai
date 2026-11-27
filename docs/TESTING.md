# CodePulse AI — Comprehensive Testing & Quality Assurance

CodePulse AI maintains a multi-layer test suite covering unit logic, integration endpoints, end-to-end user journeys, and security regressions.

---

## 1. Test Architecture & Results

All 6 backend test suites run via Vitest:

| Test File | Focus Area | Tests | Status |
| :--- | :--- | :--- | :--- |
| `tests/api.test.js` | Authentication, JWT, User Profiles & Activities | 13 | **PASS** |
| `tests/phase3.test.js` | Problem Catalog, Monaco Workspace & Draft Versioning | 12 | **PASS** |
| `tests/phase4.test.js` | Gemini AI Tutor, Progressive Hints & Guardrails | 16 | **PASS** |
| `tests/phase5.test.js` | Code Execution Sandbox & Submission Evaluation | 22 | **PASS** |
| `tests/phase6.test.js` | Learning Analytics, Spaced Revision & A/B Studies | 22 | **PASS** |
| `tests/phase7.test.js` | Production Health Probes, Security Audits & E2E Journeys | 21 | **PASS** |
| **Total** | **Full System Test Suite** | **106** | **106/106 PASS** |

---

## 2. End-to-End User Journeys Covered

- **Journey 1: Account Management:** Registration, login, profile updates, session restoration, and logout.
- **Journey 2: Coding Practice:** Catalog filtering, starter code draft initialization, and version-tracked autosave.
- **Journey 3: AI Tutor:** Progressive level unlock (Level 1 -> Level 2 -> Level 3), structured response parsing, and conversation history.
- **Journey 4: Code Execution:** Sandboxed test evaluation, hidden test case protection, Accepted verdict grading, and submission logs.
- **Journey 5: Learning Analytics & Retention:** Event telemetry, active practice heartbeats, spaced revision scheduling on Days 1, 3, 7, 14, 30, and weekly report calculations.
- **Journey 6: Security & Data Isolation:** IDOR rejection, cross-account draft modification rejection, CSRF enforcement, CORS enforcement, and CSV formula injection sanitization.

---

## 3. Running Test Suites

```bash
# Run all server test suites
cd server
npm test

# Run frontend production build verification
cd ../client
npm run build
```
