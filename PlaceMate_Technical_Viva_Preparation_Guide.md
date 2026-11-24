# PlaceMate — Technical Viva Preparation & Codebase Mastery Guide

**Project Name:** PlaceMate — College Placement & Recruitment Management System  
**Audience:** Final-Year Engineering Project Viva, External Reviewers, Technical Evaluators  
**Architecture:** Decoupled Full-Stack MERN (React 19 + Node.js 20 + Express 4.21 + MongoDB 7.0 + Mongoose 8.10)

---

## 1. Top 12 Source Files to Study Before the Demonstration

| # | Priority | File Path | Key Concepts & Functions to Master |
| :-: | :---: | :--- | :--- |
| **1** | ⭐⭐⭐ | [`backend/src/services/eligibilityService.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/services/eligibilityService.js) | `evaluateEligibility(studentProfile, job)`: Functional criteria engine evaluating min CGPA, branches (uppercase normalized), backlogs, 10th/12th %, grad year, incomplete profiles. |
| **2** | ⭐⭐⭐ | [`backend/src/models/Application.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/Application.js) | Compound unique index `applicationSchema.index({ student: 1, job: 1 }, { unique: true })`, status machine enums, `statusHistory` array. |
| **3** | ⭐⭐⭐ | [`backend/src/middleware/roleMiddleware.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/middleware/roleMiddleware.js) | `authorizeRoles(...allowedRoles)`: Higher-order middleware factory, role verification, 403 Forbidden enforcement, `requireStudent`, `requireRecruiter`, `requireAdmin`. |
| **4** | ⭐⭐⭐ | [`backend/src/middleware/authMiddleware.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/middleware/authMiddleware.js) | `authenticate`: Dual token extraction (HttpOnly cookie or Authorization Bearer header), JWT verification via `verifyJwt`, active account check (`user.isActive`). |
| **5** | ⭐⭐⭐ | [`backend/src/controllers/adminController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/adminController.js) | `getDashboardOverview` (MongoDB aggregation `$match`, `$group` by `$student` avoiding double-counting), `sanitizeCsvCell` (CSV formula injection defense). |
| **6** | ⭐⭐ | [`backend/src/utils/token.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/utils/token.js) | `signToken`, `verifyJwt`, `getCookieOptions` (`httpOnly: true`, `secure: isProd`, `sameSite: isProd ? 'none' : 'lax'`), `sendTokenResponse`, `clearTokenCookie`. |
| **7** | ⭐⭐ | [`backend/src/controllers/jobController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/jobController.js) | `createJob` (company verification requirement), `updateJob` (re-approval trigger: core edits revert published jobs to `pending_approval`), public job filtering. |
| **8** | ⭐⭐ | [`backend/src/controllers/applicationController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/applicationController.js) | `createApplication`: 11-step validation pipeline (active deadline, eligibility check, duplicate check, resume snapshotting, initial status forced to `applied`). |
| **9** | ⭐⭐ | [`backend/src/app.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/app.js) | CORS whitelist, payload limit (`1mb`), security headers (`nosniff`, `DENY`), malformed JSON syntax error handler, centralized error middleware. |
| **10** | ⭐⭐ | [`frontend/src/context/AuthContext.jsx`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/frontend/src/context/AuthContext.jsx) | `AuthProvider`: Initial mount `useEffect` executing `getCurrentUser()`, `loading` boolean state preventing premature redirects on reload, login/register/logout. |
| **11** | ⭐ | [`frontend/src/components/ProtectedRoute.jsx`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/frontend/src/components/ProtectedRoute.jsx) | Role gating wrapper evaluating `allowedRoles`, loading state spinner, redirection with `state: { from: location }`, access restricted card. |
| **12** | ⭐ | [`backend/src/models/User.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/User.js) | `userSchema`: unique email index, `role` enum, `comparePassword` method with `bcrypt.compare`, `toJSON` / `toObject` transform scrubbing `passwordHash` and `__v`. |

---

## 2. 25 Essential Technical Viva Questions & Answers

### Q1: What is the high-level architecture of PlaceMate, and how do client requests interact with the database?
**Answer:**  
PlaceMate follows a 5-tier decoupled client-server architecture:
1. **Client Tier:** React 19 Single Page Application rendered in the browser.
2. **Gateway & Security Tier:** Express middleware pipeline enforcing CORS origin whitelisting, rate limiting (`express-rate-limit`), security headers (`nosniff`, `DENY`), body size bounds (`1mb`), and cookie parsing.
3. **Routing & Authorization Tier:** `authenticate` middleware verifies the JWT signature and retrieves the active user; `authorizeRoles` enforces role-based access.
4. **Business Logic Tier:** 13 REST controllers invoke domain services (e.g., `eligibilityService.js`, `notificationService.js`).
5. **Persistence Tier:** MongoDB Atlas via Mongoose ODM, utilizing 18+ specialized indexes and compound unique constraints.

---

### Q2: Why did you choose HttpOnly cookies over localStorage for storing JWTs?
**Answer:**  
Storing JWTs in `localStorage` leaves them completely exposed to Cross-Site Scripting (XSS) attacks; any malicious or injected third-party JavaScript running on the page can execute `localStorage.getItem('token')` and exfiltrate the token.  
In PlaceMate, tokens are transmitted in an **HttpOnly cookie** (`httpOnly: true`). The browser automatically attaches the cookie to same-origin and permitted cross-origin requests, but client-side JavaScript APIs cannot read or manipulate it. Additionally, in production, we enable `secure: true` (HTTPS only) and `sameSite: 'none'` (or `'lax'` in dev) to mitigate CSRF risks.

---

### Q3: How is password security implemented in PlaceMate?
**Answer:**  
In [`backend/src/models/User.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/User.js), user passwords are never stored in plaintext. When a user registers, their plaintext password is encrypted using `bcryptjs.hash()` with **10 salt rounds**.  
During login, [`authController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/authController.js) calls `user.comparePassword(candidatePassword)`, which executes `bcrypt.compare()`. This uses a constant-time comparison algorithm, mitigating timing attacks. Furthermore, Mongoose's `toJSON` transform automatically deletes `passwordHash` whenever a user document is serialized into a JSON response.

---

### Q4: How does PlaceMate prevent privilege escalation during user registration?
**Answer:**  
In [`backend/src/controllers/authController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/authController.js), the `register` function inspects the requested `role` field. If a user attempts to supply `role: 'admin'`, the endpoint immediately rejects the request with HTTP `403 Forbidden` (`"Administrator accounts cannot be created via public registration"`).  
Administrative accounts can only be initialized internally by authorized system administrators via our dedicated setup script [`backend/src/scripts/createAdmin.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/scripts/createAdmin.js).

---

### Q5: Explain the Role-Based Access Control (RBAC) middleware implementation.
**Answer:**  
RBAC is implemented using a higher-order middleware factory in [`backend/src/middleware/roleMiddleware.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/middleware/roleMiddleware.js):
```javascript
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Authentication required' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: `Forbidden: Access requires one of [${allowedRoles.join(', ')}]` });
    }
    next();
  };
};
```
We also export convenience functions: `requireStudent`, `requireRecruiter`, and `requireAdmin`.

---

### Q6: How does the Student Eligibility Matching Engine work internally?
**Answer:**  
The eligibility engine is implemented as a pure functional service in [`backend/src/services/eligibilityService.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/services/eligibilityService.js). The function `evaluateEligibility(studentProfile, job)` evaluates 6 distinct criteria:
1. **Minimum CGPA:** `studentProfile.cgpa >= criteria.minCgpa`
2. **Eligible Branches:** Case-insensitive check: `criteria.eligibleBranches.map(b => b.toUpperCase()).includes(studentProfile.branch.toUpperCase())`
3. **Maximum Active Backlogs:** `studentProfile.activeBacklogs <= criteria.maxBacklogs`
4. **Class 10th Percentage:** `studentProfile.tenthPercentage >= criteria.minTenthPercentage`
5. **Class 12th Percentage:** `studentProfile.twelfthPercentage >= criteria.minTwelfthPercentage`
6. **Eligible Graduation Years:** `criteria.eligibleGraduationYears.includes(studentProfile.graduationYear)`

It returns an object containing `{ eligible: boolean, status, checks: [...], missingFields: [...], isVerified, summary }`.

---

### Q7: How does the system handle students with incomplete profiles during eligibility checks?
**Answer:**  
In `evaluateEligibility`, if `studentProfile` is null or missing required fields, it does not throw an exception. Instead, it pushes the missing field names (e.g. `'cgpa'`, `'branch'`) to a `missingFields` array and returns `status: 'incomplete_profile'` with `eligible: false`.  
On the frontend and in [`applicationController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/applicationController.js), this informs the candidate with an explicit message: *"Incomplete academic profile: missing cgpa, branch. Please update your profile before applying."*

---

### Q8: What is provisional eligibility versus verified eligibility?
**Answer:**  
In PlaceMate, student academic profiles maintain an `academicVerificationStatus` field (`['unverified', 'verified', 'rejected']`). When a student creates or updates their profile, it defaults to `'unverified'`.  
The eligibility engine evaluates unverified profiles provisionally so students can see matching jobs, but flags `isVerified: false` with the warning: *"Eligibility evaluation is provisional until verified by placement faculty."* Once the college registrar or TPO verifies the student's grade sheets, the status becomes `'verified'`.

---

### Q9: How do you prevent duplicate job applications if a student clicks "Apply" multiple times rapidly?
**Answer:**  
We prevent duplicate applications at **two separate layers**:
1. **Application Layer:** [`applicationController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/applicationController.js) executes `Application.findOne({ student: studentId, job: jobId })`. If found, it immediately responds with `409 Conflict`.
2. **Database Engine Layer (Concurrency Defense):** In [`backend/src/models/Application.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/Application.js), we define a compound unique index:
   ```javascript
   applicationSchema.index({ student: 1, job: 1 }, { unique: true });
   ```
   Even if concurrent requests bypass the controller check simultaneously, MongoDB's storage engine enforces uniqueness and rejects the second insert with a duplicate key error (`E11000`).

---

### Q10: What is the "Re-Approval Security Trigger" in the job posting workflow?
**Answer:**  
In traditional systems, a recruiter could post a job with attractive criteria, get it approved by the placement cell, and subsequently lower the salary or change the job role.  
In PlaceMate, [`backend/src/controllers/jobController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/jobController.js) monitors updates to published jobs. If a recruiter modifies core fields of a published job, `updateJob` automatically resets `job.status` from `'published'` back to `'pending_approval'`, and logs an audit note. The job is unlisted from the student board until the TPO re-approves the revised posting.

---

### Q11: How is Insecure Direct Object Reference (IDOR) prevented in PlaceMate?
**Answer:**  
IDOR is prevented by deriving ownership strictly from the authenticated session:
1. In `studentController.js` and `applicationController.js`, endpoints never accept `studentId` from `req.body` or `req.params`. The student's ID is derived directly from `req.user._id` (set by the verified JWT).
2. In `recruiterApplicationController.js`, the helper `verifyRecruiterJobAuthorization` checks that the authenticated recruiter belongs to the company owning the requested job before revealing candidate applications. Any cross-company request receives a `403 Forbidden`.

---

### Q12: How do you protect against Mass Assignment attacks?
**Answer:**  
Mass assignment occurs when client payloads are blindly passed into ORM/ODM update calls (e.g. `Model.create(req.body)` or `findByIdAndUpdate(id, req.body)`). An attacker could inject `role: 'admin'` or `academicVerificationStatus: 'verified'`.  
In PlaceMate, all controllers explicitly destructure only allowed fields:
```javascript
const { phoneNumber, collegeName, degree, branch, cgpa, skills } = req.body;
```
Fields like `role`, `verificationStatus`, `reviewedBy`, and `academicVerificationHistory` are never accepted from request bodies.

---

### Q13: How does PlaceMate protect CSV exports from Spreadsheet Formula Injection (CSV Injection)?
**Answer:**  
In [`backend/src/controllers/adminController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/adminController.js), if an exported user name or company starts with characters like `=`, `+`, `-`, `@`, `\t`, or `\r`, spreadsheet applications like Microsoft Excel or LibreOffice Calc might interpret that cell as an executable formula or dynamic data exchange (DDE) command.  
Our helper `sanitizeCsvCell(value)` detects these characters and prepends an apostrophe (`'`), neutralizing formula execution while escaping internal quotes per RFC 4180.

---

### Q14: How does the Admin placement analytics engine avoid double-counting candidates who receive multiple job offers?
**Answer:**  
If a high-performing student receives offers from 3 companies, a simple `countDocuments({ status: 'selected' })` would return 3, giving a misleading placement rate.  
In [`adminController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/adminController.js), we use MongoDB's aggregation framework:
```javascript
const uniqueSelectedStudentsAgg = await Application.aggregate([
  { $match: { status: 'selected' } },
  { $group: { _id: '$student' } },
  { $count: 'count' }
]);
```
By grouping by `$student`, every placed candidate is counted exactly once, providing an accurate metric of unique students placed.

---

### Q15: What is the purpose of the statusHistory array in the Application schema?
**Answer:**  
Rather than only storing the current status string, [`Application.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/Application.js) maintains an embedded array of subdocuments:
```javascript
statusHistory: [{
  previousStatus: String,
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt: { type: Date, default: Date.now },
  reason: { type: String, default: '' }
}]
```
This preserves an immutable, timestamped audit log of every stage transition, identifying who made the decision and recording feedback reasons.

---

### Q16: How does the application prevent unaccredited companies from posting jobs?
**Answer:**  
In [`backend/src/models/Company.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/Company.js), company documents initialize with `verificationStatus: 'pending'`.  
When a recruiter attempts to post a job in [`jobController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/jobController.js), the controller fetches the recruiter's linked company. If `company.verificationStatus !== 'verified'`, the request is rejected with `403 Forbidden` (`"Company must be verified by an administrator before posting jobs"`).

---

### Q17: How is context-aware messaging implemented between students and recruiters?
**Answer:**  
Rather than building an unlinked social chat, conversations in PlaceMate are strictly bound to recruitment applications. In [`backend/src/models/Conversation.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/models/Conversation.js), the schema defines:
```javascript
conversationSchema.index({ application: 1 }, { unique: true });
```
This guarantees exactly one conversation thread per job application. Both the student and the recruiter are stored in `participants`, and [`messageController.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/controllers/messageController.js) checks that the caller is in `participants` before allowing messages to be read or sent.

---

### Q18: What happens when a user refreshes the page in the React frontend? How is authentication state restored?
**Answer:**  
In [`frontend/src/context/AuthContext.jsx`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/frontend/src/context/AuthContext.jsx), an initial `useEffect` calls `getCurrentUser()` (`GET /api/auth/me`).  
Because Axios is configured with `withCredentials: true`, the browser automatically transmits the HttpOnly `token` cookie. The backend verifies the token and returns the user object.  
While this request is in flight, the `loading` state remains `true`, preventing `ProtectedRoute` from prematurely kicking the user to `/login`.

---

### Q19: How do you handle SPA routing on static hosting services like Netlify or Vercel?
**Answer:**  
In a client-side routing application, refreshing `/student/dashboard` causes the static web server to look for an actual physical file at that path, which returns a 404 error.  
To resolve this:
- For **Netlify**: We created [`frontend/public/_redirects`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/frontend/public/_redirects) with the rewrite rule: `/* /index.html 200`.
- For **Vercel**: We created [`frontend/vercel.json`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/frontend/vercel.json) with rewrites mapping `"source": "/(.*)"` to `"destination": "/index.html"`.

---

### Q20: What database indexing strategy is implemented across PlaceMate?
**Answer:**  
PlaceMate defines 18+ specialized indexes across its 9 Mongoose schemas:
1. **Unique Indexes:** `User.email`, `Company.companyName`, `StudentProfile.user`, `RecruiterProfile.user`, `Conversation.application`.
2. **Compound Unique Index:** `Application.{ student: 1, job: 1 }` (guarantees zero duplicate submissions).
3. **Compound Query Indexes:** `Notification.{ recipient: 1, isRead: 1, createdAt: -1 }`, `Job.{ status: 1, applicationDeadline: 1 }`.
4. **Text Search Index:** `Job.{ title: 'text', description: 'text', requiredSkills: 'text' }` for full-text job searches.

---

### Q21: How are malformed JSON payloads and large request bodies handled to prevent Denial-of-Service?
**Answer:**  
In [`backend/src/app.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/app.js), body size is restricted to `1mb`: `express.json({ limit: '1mb' })`.  
If an attacker sends malformed JSON syntax, Express's body parser throws a `SyntaxError`. Our centralized error middleware catches this explicitly:
```javascript
if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
  return res.status(400).json({ success: false, message: 'Malformed JSON payload in request body.' });
}
```
This prevents uncaught server crashes and returns a clean 400 response.

---

### Q22: What HTTP security headers were implemented and why?
**Answer:**  
In [`backend/src/app.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/app.js), native middleware injects:
1. `X-Content-Type-Options: nosniff`: Prevents browsers from MIME-sniffing responses away from the declared content-type.
2. `X-Frame-Options: DENY`: Prevents the application from being embedded in `<iframe>` tags, blocking clickjacking attacks.
3. `X-XSS-Protection: 1; mode=block`: Activates cross-site scripting filters in legacy browsers.
4. `Strict-Transport-Security`: Enforces HTTPS communication in production environments.

---

### Q23: How does the Profile Completion calculation work?
**Answer:**  
In [`backend/src/services/profileCompletionService.js`](file:///C:/Users/mohammad%20saif/.gemini/antigravity/scratch/placemate/backend/src/services/profileCompletionService.js), `calculateProfileCompletion` evaluates 4 weighted sections:
- **Academics (40%):** Validates presence of `cgpa` and `branch`.
- **Skills (20%):** Validates `skills` array length `> 0`.
- **Projects (20%):** Validates `projects` array length `> 0`.
- **Resume (20%):** Validates existence of `resume.url`.

The function sums the weights, returns a percentage score (0–100%), a boolean `isComplete`, and returns arrays of completed and missing sections.

---

### Q24: Explain the automated test verification results across the project.
**Answer:**  
The repository contains 10 automated test suites executed via Node.js native test runners against an active database server:
- Phase 2 (Auth & RBAC): 13/13 passed
- Phase 3 (Student Profiles): 10/10 passed
- Phase 4 (Recruiter & Company): 15/15 passed
- Phase 5 (Job Management): 29/29 passed
- Phase 6 (Eligibility Engine): 22/22 passed
- Phase 7 (Student Applications): 24/24 passed
- Phase 8 (Candidate Decisions): 22/22 passed
- Phase 9 (Notifications & Chat): 28/28 passed
- Phase 10 (Admin & Analytics): 31/31 passed
- Phase 11 (E2E Security Audit): 41/41 passed  
**Total: 235 passed, 0 failed (100% pass rate).**

---

### Q25: If you were given another month to expand PlaceMate, what architectural upgrades would you prioritize?
**Answer:**  
We would prioritize four architectural enhancements outlined in our technical roadmap:
1. **AI Resume Parsing (ATS):** A Python microservice using NLP to parse PDF resumes and compute semantic ATS match scores against job postings.
2. **WebSockets (Socket.io):** Upgrading notification and chat polling to real-time WebSockets with Twilio SMS / SendGrid email fallbacks.
3. **Cross-Platform Mobile App:** Building a React Native mobile client reusing the authenticated REST APIs.
4. **Predictive Analytics:** Training machine learning classification models on historical placement data to forecast hiring trends and identify at-risk students for early intervention.
