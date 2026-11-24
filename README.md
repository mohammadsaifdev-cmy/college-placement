# PlaceMate — College Placement and Recruitment Management System

> **Phase 12: Deployment and Production Readiness**

PlaceMate is a full-stack MERN platform designed to automate and streamline campus placement drives for Students, Recruiters, and Placement Faculty/Admins.

📖 For complete production cloud deployment instructions, see [**DEPLOYMENT.md**](./DEPLOYMENT.md).

---

## 📁 Project Architecture

The project uses a decoupled monorepo structure with ES Modules used consistently across both the Express backend and React frontend:

```
placemate/
├── backend/                  # Node.js + Express REST API Server
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js         # Mongoose MongoDB connection module
│   │   ├── controllers/
│   │   │   ├── authController.js         # Register, Login, Me, Logout handlers
│   │   │   ├── studentController.js      # Student Profile CRUD & completion engine
│   │   │   ├── recruiterController.js    # Recruiter Profile CRUD
│   │   │   ├── companyController.js      # Company registration & access control
│   │   │   ├── adminController.js        # Admin dashboard overview, analytics, student directory & CSV exports
│   │   │   ├── adminCompanyController.js # Admin verification & audit management
│   │   │   ├── jobController.js          # Job CRUD, public search & company filtering
│   │   │   ├── adminJobController.js     # Admin job approval & rejection workflow
│   │   │   ├── eligibilityController.js  # Student eligibility evaluation & matching
│   │   │   ├── applicationController.js  # Student applications, tracking & withdrawals
│   │   │   ├── recruiterApplicationController.js # Recruiter candidate review, shortlisting & offers
│   │   │   ├── notificationController.js # User notifications retrieval & read receipts
│   │   │   └── messageController.js      # In-App Messaging & recruitment conversations
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js         # JWT verification (authenticate & optionalAuthenticate)
│   │   │   ├── roleMiddleware.js         # RBAC (student, recruiter, admin)
│   │   │   └── rateLimiter.js            # Login & registration rate limiters
│   │   ├── models/
│   │   │   ├── User.js                   # User auth credentials & role
│   │   │   ├── StudentProfile.js         # Student academic & placement profile
│   │   │   ├── RecruiterProfile.js       # Recruiter corporate designation & company link
│   │   │   ├── Company.js                # Company model with verification & audit trail
│   │   │   ├── Job.js                    # Job postings with criteria & status lifecycle
│   │   │   ├── Application.js            # Job applications with status history & unique index
│   │   │   ├── Notification.js           # Multi-event notifications with read status & entity refs
│   │   │   ├── Conversation.js           # Recruitment thread between recruiter & applicant
│   │   │   └── Message.js                # Individual direct messages with audit timestamps
│   │   ├── routes/
│   │   │   ├── healthRoutes.js           # Health-check router (GET /api/health)
│   │   │   ├── authRoutes.js             # Auth endpoints (/register, /login, /me, /logout)
│   │   │   ├── studentRoutes.js          # Student profile endpoints (/profile, /completion)
│   │   │   ├── recruiterRoutes.js        # Recruiter endpoints (/profile, /jobs, /jobs/:jobId/applications, /status)
│   │   │   ├── companyRoutes.js          # Company endpoints (POST /, GET /my, GET /:id)
│   │   │   ├── adminRoutes.js            # Admin endpoints (/companies, /jobs/pending, approve/reject)
│   │   │   ├── jobRoutes.js              # Job endpoints (GET /, POST /, GET /eligible, GET /:id, GET /:id/eligibility)
│   │   │   ├── applicationRoutes.js      # Application endpoints (POST /, GET /my, /stats, /check/:jobId, /:id, /:id/withdraw)
│   │   │   ├── notificationRoutes.js     # Notification endpoints (GET /, /unread-count, PATCH /read-all, /:id/read)
│   │   │   ├── messageRoutes.js          # In-app messaging endpoints (/conversations, /messages, /unread-count)
│   │   │   └── roleTestRoutes.js         # RBAC verification endpoints
│   │   ├── scripts/
│   │   │   └── createAdmin.js            # Secure initial admin provisioning script
│   │   ├── services/
│   │   │   ├── profileCompletionService.js # Weighted completeness scoring engine
│   │   │   ├── eligibilityService.js     # Multi-criteria student job matching & evaluation
│   │   │   └── notificationService.js    # Reliable async notification event dispatcher
│   │   ├── tests/
│   │   │   ├── auth.test.js              # 13 Phase 2 auth & RBAC integration tests
│   │   │   ├── studentProfile.test.js    # 10 Phase 3 student profile integration tests
│   │   │   ├── recruiterCompany.test.js  # 15 Phase 4 recruiter & company integration tests
│   │   │   ├── jobManagement.test.js     # 29 Phase 5 job posting & management tests
│   │   │   ├── eligibility.test.js       # 22 Phase 6 eligibility & matching engine tests
│   │   │   ├── application.test.js       # 24 Phase 7 student applications & tracking tests
│   │   │   ├── recruiterApplications.test.js # 22 Phase 8 recruiter applications & shortlisting tests
│   │   │   ├── notificationsMessaging.test.js # 28 Phase 9 notifications & messaging tests
│   │   │   ├── adminAnalytics.test.js    # 31 Phase 10 admin management, analytics & CSV tests
│   │   │   └── e2eSecurityAudit.test.js  # 41 Phase 11 end-to-end workflows & security audit tests
│   │   ├── utils/
│   │   │   └── token.js                  # JWT signing & secure HttpOnly cookie helpers
│   │   ├── app.js                      # Express app, CORS, cookieParser, parsers & errors
│   │   └── server.js                   # Server bootstrap & port listener
│   ├── .env.example                    # Backend environment template
│   ├── .env                            # Local environment file (gitignored)
│   └── package.json
│
├── frontend/                 # React SPA (Vite + Tailwind CSS v4)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx              # Navigation with unread badges, bell, and role-based links
│   │   │   └── ProtectedRoute.jsx      # Role-based route guard
│   │   ├── context/
│   │   │   ├── authContextDef.js       # Auth context definition
│   │   │   └── AuthContext.jsx         # Auth provider & session management
│   │   ├── hooks/
│   │   │   └── useAuth.js              # Custom auth hook
│   │   ├── pages/
│   │   │   ├── Home.jsx                # Overview landing & live status
│   │   │   ├── Login.jsx               # User sign in with error handling
│   │   │   ├── Register.jsx            # Student & recruiter registration
│   │   │   ├── jobs/
│   │   │   │   ├── JobList.jsx         # Public/Student job listings with search & filters
│   │   │   │   └── JobDetails.jsx      # Job posting with eligibility & Apply modal
│   │   │   ├── student/
│   │   │   │   ├── StudentDashboard.jsx# Student portal with metrics & application stats
│   │   │   │   ├── StudentProfile.jsx  # 7-section placement profile editor
│   │   │   │   └── StudentApplications.jsx # Applications tracker & withdrawal workflow
│   │   │   ├── recruiter/
│   │   │   │   ├── RecruiterDashboard.jsx # Recruiter portal with job management table
│   │   │   │   ├── RecruiterProfile.jsx   # Recruiter profile editor
│   │   │   │   ├── CompanyForm.jsx        # Company registration & updates
│   │   │   │   ├── CreateJob.jsx          # Job creation form with eligibility builder
│   │   │   │   ├── EditJob.jsx            # Job editor with re-verification safeguards
│   │   │   │   └── JobApplications.jsx    # Candidate review, shortlisting, selection & messaging
│   │   │   ├── admin/
│   │   │   │   ├── AdminDashboard.jsx     # Admin metrics & placement analytics dashboard
│   │   │   │   ├── AdminStudents.jsx      # Student directory, verification modal & activation toggle
│   │   │   │   ├── AdminCompanies.jsx     # Company verification console & audit trail
│   │   │   │   └── AdminJobs.jsx          # Job posting approval console with rejection modal
│   │   │   ├── shared/
│   │   │   │   ├── CompanyDetails.jsx     # Public/privileged company details
│   │   │   │   ├── Notifications.jsx      # Notifications inbox with filters and mark-all-read
│   │   │   │   └── Messages.jsx           # Two-pane direct messaging center with polling
│   │   │   └── NotFound.jsx            # 404 handler
│   │   ├── services/
│   │   │   ├── api.js                  # Axios instance (withCredentials: true)
│   │   │   ├── authService.js          # Auth API calls
│   │   │   ├── studentService.js       # Student profile API calls
│   │   │   ├── recruiterService.js     # Recruiter profile & company API calls
│   │   │   ├── jobService.js           # Public & recruiter job API calls
│   │   │   ├── applicationService.js   # Student application submission & tracking API calls
│   │   │   ├── recruiterService.js     # Candidate review & decision API calls
│   │   │   ├── notificationService.js  # Notifications retrieval & read receipt API calls
│   │   │   ├── messageService.js       # In-app messaging & conversation API calls
│   │   │   └── adminService.js         # Admin company & job approval API calls
│   │   ├── App.jsx                     # React Router route registry with guards
│   │   ├── main.jsx                    # React DOM entry point
│   │   └── index.css                   # Tailwind CSS v4 import
│   ├── .env.example                    # Frontend environment template
│   ├── .env                            # Local environment file (gitignored)
│   ├── vite.config.js                  # Vite config with @tailwindcss/vite plugin
│   └── package.json
│
├── .gitignore                          # Comprehensive ignore rules
├── package.json                        # Root workspace scripts (runs both apps concurrently)
└── README.md
```

---

## ⚙️ Prerequisites

- **Node.js**: `v18.0.0` or higher (verified on Node `v22.20.0`)
- **npm**: `v9.0.0` or higher
- **MongoDB**: MongoDB Atlas connection URI or local MongoDB running at `mongodb://localhost:27017`

---

## 🚀 Quick Start Guide

### 1. Installation

From the root `placemate/` directory, install all dependencies across the entire workspace in one command:

```bash
npm run install:all
```

### 2. Configure Environment Variables

#### Backend Configuration (`backend/.env`):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/placemate
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
```

#### Frontend Configuration (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🏃‍♂️ Running the Application

### Option A: Run Both Concurrently (Recommended)

From the root `placemate/` directory:

```bash
npm run dev
```

This starts:
- **Backend API**: `http://localhost:5000`
- **Frontend App**: `http://localhost:5173`

---

### Option B: Run Services Individually

#### Start the Backend:
```bash
cd backend
npm run dev
```

#### Start the Frontend:
```bash
cd frontend
npm run dev
```

---

## 🛡️ Creating the Initial Administrator Account

Public registration for the `admin` role is strictly blocked on the backend. To create an administrative account, use the secure CLI provisioning script:

```bash
cd backend
node src/scripts/createAdmin.js "Placement Officer" "admin@placemate.edu" "SuperSecretPass2026!"
```

---

## 📡 REST API Reference

### Phase 10 Admin Dashboard, Management & Placement Analytics Endpoints:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard/overview` | Admin Only | High-level system counts: students (active/inactive), recruiters, companies (pending/verified/rejected), jobs (pending/published/closed/expired), application breakdown, unique placed students, and placement/conversion rates |
| `GET` | `/api/admin/analytics` | Admin Only | Placement analytics aggregations: status funnel, selections by branch, company placement stats, job-wise stats, graduation batch stats, conversion rates |
| `GET` | `/api/admin/students` | Admin Only | Paginated student directory with search (name/email) and filters (`branch`, `graduationYear`, `academicVerificationStatus`, `isActive`) |
| `GET` | `/api/admin/students/:id` | Admin Only | Detailed student academic profile, verified history audit trail, and application history |
| `PATCH` | `/api/admin/students/:id/verify` | Admin Only | Approves (`verified`) or rejects (`rejected`, mandatory reason) academic records, appends to `academicVerificationHistory`, and notifies student |
| `PATCH` | `/api/admin/students/:id/status` | Admin Only | Toggles student account activation state (`isActive: true/false`) |
| `GET` | `/api/admin/jobs` | Admin Only | Lists all campus jobs with status filtering, keyword search, and pagination |
| `GET` | `/api/admin/reports/:type/csv` | Admin Only | Streams UTF-8 RFC 4180 CSV export for `students`, `applications`, or `companies` with formula injection sanitization |

### Phase 9 Notifications & In-App Messaging Endpoints:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | Lists notifications for the current user with pagination and filter |
| `GET` | `/api/notifications/unread-count` | Authenticated | Returns current unread notifications count |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Marks a specific user notification as read |
| `PATCH` | `/api/notifications/read-all` | Authenticated | Marks all unread notifications for current user as read |
| `GET` | `/api/messages/conversations` | Authenticated | Lists current user's active conversations |
| `POST` | `/api/messages/conversations` | Recruiter Only | Initiates a direct messaging conversation with candidate for an authorized job application |
| `GET` | `/api/messages/conversations/:conversationId` | Conversation Participant | Returns paginated messages for conversation |
| `POST` | `/api/messages/conversations/:conversationId` | Conversation Participant | Sends a reply message in an active conversation |
| `GET` | `/api/messages/unread-count` | Authenticated | Returns count of unread messages across all user conversations |

### Phase 8 Recruiter Application Management & Shortlisting Endpoints:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/recruiters/jobs/:jobId/applications` | Company Recruiter / Admin | Lists candidate applications for job with status filtering, name search & pagination |
| `GET` | `/api/recruiters/jobs/:jobId/application-summary` | Company Recruiter / Admin | Aggregated database metrics for job applications (total, applied, review, shortlisted, selected, etc.) |
| `GET` | `/api/recruiters/applications/:applicationId` | Company Recruiter / Admin | Full candidate profile, academic records, skills, projects, certifications & resume |
| `PATCH` | `/api/recruiters/applications/:applicationId/status` | Company Recruiter / Admin | Controlled status transitions (`under_review`, `shortlisted`, `selected`, `rejected`) with audit notes |

### Phase 7 Student Application Endpoints:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/applications` | Student Only | Submits application for published, open job after evaluating backend eligibility |
| `GET` | `/api/applications/my` | Student Only | Lists authenticated student's applications with pagination & status filters |
| `GET` | `/api/applications/stats` | Student Only | Returns counts of student's applications grouped by status |
| `GET` | `/api/applications/check/:jobId` | Student Only | Checks whether student has already applied for a specific job |
| `GET` | `/api/applications/:id` | Student Owner / Company Recruiter / Admin | Returns populated application details with strict company/owner authorization |
| `PATCH` | `/api/applications/:id/withdraw` | Student Owner Only | Withdraws application prior to shortlist / selection and logs audit history |

### Phase 5 & 6 Job & Eligibility Endpoints:

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/jobs` | Public / Students | Lists published, active jobs with search, filtering & pagination |
| `POST` | `/api/jobs` | Recruiter (Verified Company) | Creates a job posting (default: `pending_approval` or `draft`) |
| `GET` | `/api/jobs/eligible` | Student Only | Evaluates & lists published active jobs that student qualifies for |
| `GET` | `/api/jobs/:id` | Public / Authenticated | Public view for published jobs; includes student eligibility card & application state |
| `GET` | `/api/jobs/:id/eligibility` | Student Only | Returns detailed criterion breakdown & status (`eligible`, `not_eligible`, `incomplete_profile`) |
| `PUT` | `/api/jobs/:id` | Recruiter Owner | Updates job details; reverts published job to `pending_approval` |
| `DELETE` | `/api/jobs/:id` | Recruiter Owner | Deletes recruiter's job posting |
| `GET` | `/api/recruiters/jobs` | Recruiter | Returns jobs created by recruiter's company with status filtering & application counts |
| `GET` | `/api/admin/jobs/pending` | Admin Only | Returns jobs awaiting placement officer review |
| `PATCH` | `/api/admin/jobs/:id/approve` | Admin Only | Approves pending job (transitions status to `published`) |
| `PATCH` | `/api/admin/jobs/:id/reject` | Admin Only | Rejects job with mandatory `rejectionReason` |

---

## 🧪 Running Automated Tests

PlaceMate includes **235 automated integration tests** covering Phases 2 through 11 with 100% pass rate:

```bash
cd backend
npm test
```

Or run individual suites:
```bash
# Run Auth & RBAC tests (13 tests)
npm run test:auth

# Run Student Profile tests (10 tests)
npm run test:profile

# Run Recruiter & Company tests (15 tests)
npm run test:company

# Run Job Posting & Management tests (29 tests)
npm run test:job

# Run Eligibility & Matching Engine tests (22 tests)
npm run test:eligibility

# Run Student Applications & Tracking tests (24 tests)
npm run test:application

# Run Recruiter Candidate Management & Shortlisting tests (22 tests)
npm run test:recruiter-applications

# Run Notifications & Messaging tests (28 tests)
npm run test:notifications

# Run Admin Dashboard, Management & Analytics tests (31 tests)
npm run test:admin-analytics

# Run Phase 11 End-to-End & Security Audit tests (41 tests)
npm run test:e2e
```

### Phase 11: End-to-End Integration & Security Audit (41/41 tests passed)
#### Complete Student Workflow:
1. Student registration returns 201 with role "student" and scrubs passwordHash
2. Student login succeeds and returns JWT token
3. Student profile created and updated with academic metrics (CGPA, backlogs, branch)
4. Academic information is unverified by default upon creation and tamper-resistant
5. Student retrieves published campus jobs list
6. Eligibility matching correctly confirms candidate is eligible for Job A and ineligible for Job B
7. Student successfully applies for eligible job and initial status is set to "applied"
8. Duplicate application submission for the same job is rejected with 409 Conflict
9. Student retrieves application history containing the submitted application
10. Student receives in-app notification when application status changes
11. Student application dashboard stats accurately reflect the new status
12. Student withdraws an eligible application before shortlist/selection

#### Complete Recruiter Workflow:
13. Recruiter registers and logs in successfully
14. Recruiter updates designation and corporate contact details
15. Recruiter creates company profile successfully
16. Newly registered company has verificationStatus: "pending"
17. Job creation is blocked (403 Forbidden) while company verificationStatus is pending
18. Administrator verifies the company profile
19. Recruiter creates job posting with initial status "pending_approval"
20. Administrator approves and publishes the job posting
21. Recruiter retrieves candidate applications for their authorized job posting
22. Recruiter reviews candidate academic profile, CGPA, and contact info
23. Application successfully transitions: applied -> under_review -> shortlisted -> selected
24. Applicant receives notification when recruiter finalizes placement selection
25. Unauthorized cross-company candidate access is blocked with 403 Forbidden

#### Complete Administrator Workflow:
26. Administrator logs in and verifies admin session credentials
27. Administrator reviews pending corporate partner verification requests
28. Administrator rejects company with audit reason recorded
29. Administrator retrieves pending job posting approvals
30. Administrator rejects job posting with required rejection reason recorded
31. Administrator reviews student academic profile and verification status
32. Administrator verifies student academics and appends audit record
33. Administrator retrieves server-aggregated dashboard overview metrics
34. Dashboard metrics precisely match actual MongoDB document counts
35. Administrator exports official CSV placement report with RFC 4180 escaping

#### Security Audit & Vulnerability Mitigations:
36. Public registration for "admin" role is rejected with 403 Forbidden
37. Deactivated user accounts are rejected with 403 Forbidden on login and token authentication
38. Invalid MongoDB ObjectId parameter returns safe 400 Bad Request
39. Malformed JSON payload is rejected safely with 400 Bad Request
40. User profile responses strictly exclude passwordHash and private metadata
41. Authentication sets HttpOnly cookie preventing client-side script token theft

### Phase 10: Admin Dashboard, Management & Placement Analytics (31/31 tests passed)
1. Unauthenticated requests to admin endpoints return 401 Unauthorized
2. Student role cannot access admin dashboard/management endpoints (403 Forbidden)
3. Recruiter role cannot access admin dashboard/management endpoints (403 Forbidden)
4. Authorized administrators can access permitted endpoints (200 OK)
5. Student directory listing and pagination calculate accurate counts and page metadata
6. Case-insensitive search (name/email) and filter (branch, year, verification status) return matching records
7. Admin can retrieve full student profile, academic metrics, and application history for review
8. Authorized academic verification updates status (`verified`/`rejected`) and appends audit entry
9. Unauthorized roles cannot verify academic records (403 Forbidden)
10. Academic verification history is preserved across ordinary student profile updates
11. Admin can retrieve companies with verification status filtering and pagination
12. Authorized company verification sets status to verified and appends audit record
13. Rejection of company requires a non-empty reason (400 Bad Request)
14. Recruiters cannot approve their own company (403 Forbidden)
15. Invalid company IDs handled safely with 400 Bad Request
16. Admin can retrieve pending job approvals
17. Authorized job approval transitions job to `published`
18. Job rejection requires a non-empty reason (400 Bad Request)
19. Jobs belonging to unverified companies cannot be approved (400 Bad Request)
20. Recruiters cannot use admin job approval endpoints (403 Forbidden)
21. Dashboard metrics match exact server-side database counts (students, recruiters, companies, jobs)
22. Application status breakdown totals match exact database state
23. Unique selected-student counts do not double-count candidates with multiple job offers
24. Branch and company placement aggregations calculate accurate server-side counts
25. Empty datasets handle safely with zero-counts and empty arrays without exceptions
26. Unauthorized analytics requests are rejected (403 Forbidden)
27. CSV report export strictly enforces admin authorization (401/403)
28. Exported CSV records strictly follow requested query filters
29. Sensitive fields (`passwordHash`, tokens) are completely excluded from CSV exports
30. Spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`) is sanitized safely
31. Invalid report types return 400 Bad Request safely

### Phase 8 Recruiter Candidate Management & Shortlisting Test Scenarios Covered:
1. Authorized recruiter retrieves candidate applications for their job posting (count: 3)
2. Recruiter cannot access applications for another company's job (403 Forbidden)
3. Unauthenticated access is rejected (401 Unauthorized)
4. Student role is forbidden from recruiter application-management endpoints (403 Forbidden)
5. Recruiter can retrieve authorized candidate details (academics, skills, resume)
6. Cross-company candidate details access denial (403 Forbidden)
7. Transition: `applied` -> `under_review` succeeds with audit trail
8. Transition: `under_review` -> `shortlisted` succeeds
9. Direct transition: `applied` -> `shortlisted` succeeds
10. Transition: `shortlisted` -> `rejected` with decision reason recorded
11. Transition: `shortlisted` -> `selected` (final offer stage) succeeds
12. Invalid status transitions rejected (cannot jump `applied` -> `selected`, cannot revert terminal statuses, cannot transition to `withdrawn`)
13. Student role cannot access status update decision endpoint (403 Forbidden)
14. Mass-assignment tamper resistance (recruiter cannot manipulate immutable student or job references)
15. Status history & rejection reason audit verification (verifies previousStatus, newStatus, timestamp, authorized actor, reason)
16. Aggregated application summary verification (`total`, `applied`, `under_review`, `shortlisted`, `selected`, `rejected`, `withdrawn`)
17. Recruiter applications pagination works (`page`, `limit`, `total`, `totalPages`)
18. Status filtering on candidate applications (`?status=selected`, etc.)
19. Search by student name/email returns matching candidates scoped exclusively to authorized job
20. Scrubbing of sensitive information (password hashes and authentication tokens excluded)
21. Invalid application ID format returns 400 Bad Request on GET and PATCH
22. Real-time synchronization: Student application tracking immediately reflects recruiter status changes to `selected`

### Phase 7 Student Job Applications Test Scenarios Covered:
1. Eligible student successfully applies and initial status is set to `applied`
2. Unauthenticated request to submit application returns 401 Unauthorized
3. Recruiter role is denied from submitting job applications (403 Forbidden)
4. Ineligible student (CGPA below threshold, branch mismatch) application is rejected with 400 Bad Request
5. Student with missing required CGPA/profile fields cannot apply (returns 400 `incomplete_profile`)
6. Student cannot apply to an unpublished draft job (400 Bad Request)
7. Student cannot apply to a job pending approval (400 Bad Request)
8. Student cannot apply to an admin-rejected job (400 Bad Request)
9. Student cannot apply to a closed job (400 Bad Request)
10. Student cannot apply after application deadline has expired (400 Bad Request)
11. Duplicate application for same job is rejected with 409 Conflict
12. Database unique compound index `{ student: 1, job: 1 }` blocks concurrent duplicate records (E11000)
13. Mass assignment protection: Student cannot set initial status to `selected` or `shortlisted`
14. Student lists their own applications exclusively (isolation from other students)
15. Student cannot access another student's private application (403 Forbidden)
16. Authorized recruiter can access applications for their company's jobs (200 OK)
17. Recruiter from an unrelated company cannot view applications for another company's jobs (403 Forbidden)
18. Student successfully withdraws their application (`status: 'withdrawn'`, `withdrawnAt` recorded)
19. Student cannot withdraw another student's application (403 Forbidden)
20. Invalid withdrawal transitions rejected (already withdrawn: 400, selected: 400, shortlisted: 400)
21. Application pagination returns requested limit and correct pagination metadata
22. Status filtering (`?status=withdrawn`) returns only matching applications
23. Invalid application ID format returns 400 Bad Request on GET and PATCH
24. Private data (`passwordHash`, JWT tokens) is completely scrubbed from responses

### Phase 6 Student Job Eligibility & Matching Test Scenarios Covered:
1. Student meets all configured criteria (`eligible: true`, `status: eligible`)
2. CGPA below minimum returns `eligible: false` and specific criterion check failure
3. CGPA exactly equal to required minimum satisfies requirement
4. Ineligible branch returns `eligible: false` and branch check failure
5. Branch comparison is case-insensitive (e.g., `"cse"` matches `"CSE"`)
6. Backlogs exceeding configured limit cause eligibility check failure
7. Backlog count exactly equal to permitted maximum passes requirement
8. Class 10th percentage below required minimum fails check
9. Class 12th percentage below required minimum fails check
10. Graduation year not in eligible batches fails check
11. Job with no configured academic criteria marks candidate as eligible
12. Student with missing profile returns `incomplete_profile` and missing fields
13. Incomplete academic profile identifies specific missing required criteria fields
14. Distinguishes provisional evaluation when `academicVerificationStatus` is unverified
15. Unauthenticated requests to eligibility endpoint return 401 Unauthorized
16. Non-student roles (recruiter, admin) are forbidden from student eligibility endpoints (403)
17. Security: Student identity bound to authenticated session (client query/body studentId ignored)
18. Unpublished draft job cannot be evaluated through student endpoint (returns 404)
19. Rejected job cannot be evaluated through student endpoint (returns 404)
20. Expired job past deadline cannot be evaluated through student endpoint (returns 404)
21. Eligible jobs endpoint returns only jobs matching student criteria and excludes non-matching/incomplete
22. Pagination works correctly on eligible jobs list (`page`, `limit`, `total`, `totalPages`)

### Phase 5 Job Posting & Management Test Scenarios Covered:
1. Recruiter creates job for verified company with default status `pending_approval`
2. Recruiter creates job explicitly as `draft`
3. Recruiter without company cannot create job (400 Bad Request)
4. Recruiter with unverified/pending company cannot post jobs (403 Forbidden)
5. Missing required fields validation (400 Bad Request)
6. Past application deadline rejection (400 Bad Request)
7. Invalid eligibility criteria rejection (CGPA > 10, backlogs < 0)
8. Security: Recruiter cannot directly set status to `published` on creation
9. Recruiter lists company jobs with status filtering and pagination
10. Recruiter updates job details successfully
11. Security: Modifying core details of a published job automatically reverts status to `pending_approval`
12. Security: Recruiter from another company cannot modify job (403 Forbidden)
13. Recruiter closes job (`status: closed`)
14. Recruiter deletes draft or closed job
15. Student role is forbidden from creating jobs (403 Forbidden)
16. Student role is forbidden from updating or deleting jobs (403 Forbidden)
17. Admin retrieves pending jobs list with populated company and recruiter info
18. Admin approves job posting, setting status to `published` and recording audit data
19. Admin cannot approve job if company is not verified (400 Bad Request)
20. Admin cannot reject job without providing a non-empty `rejectionReason` (400 Bad Request)
21. Admin rejects job with mandatory reason recorded
22. Non-admins (recruiters, students) cannot approve or reject jobs (403 Forbidden)
23. Public/Student listing exclusively returns published jobs (excludes drafts, pending, rejected, closed)
24. Public listing automatically excludes jobs past their application deadline
25. Public search query accurately filters jobs by keyword / title / skills
26. Public listings accurately filter by `jobType` and `workMode`
27. Public listings calculate pagination metadata correctly (`page`, `limit`, `total`, `totalPages`)
28. Job detail enforces strict role authorization and sensitive field scrubbing (hides recruiter email and admin notes from candidates)

### Phase 9: Notifications & In-App Messaging (28/28 tests passed)

1. Authenticated user retrieves their notifications (200 OK)
2. Unauthenticated request to notifications returns 401 Unauthorized
3. User cannot retrieve another user's notifications (user isolation)
4. User can mark their own notification as read (200 OK)
5. User cannot mark another user's notification as read (403 Forbidden)
6. Mark-all-read affects only the current user's notifications
7. Unread counts match database records accurately
8. Pagination works correctly for notifications
9. Invalid notification IDs return 400 Bad Request safely
10. Application submission triggers the expected recruiter notification
11. Recruiter status change triggers the expected student notification
12. Application withdrawal triggers the expected authorized notification
13. Notification responses do not expose sensitive credentials or tokens
14. Job publication notifications follow the intended eligibility rules
15. Authorized recruiter can initiate a conversation with an eligible candidate
16. Unrelated recruiter cannot initiate a restricted conversation (403 Forbidden)
17. Student can reply to an authorized conversation (201 Created)
18. Unauthenticated messaging requests return 401 Unauthorized
19. Unauthorized roles (student initiating conversation) are rejected (403 Forbidden)
20. Sender identity cannot be manipulated through request fields (derived strictly from session)
21. Users cannot retrieve another user's conversation (403 Forbidden)
22. Users cannot retrieve messages from an unauthorized conversation (403 Forbidden)
23. Message content validation rejects empty/whitespace content with 400 Bad Request
24. Sending messages updates the recipient's unread message count accurately
25. Marking conversation messages as read clears recipient unread count
26. Pagination works correctly for conversations and message histories
27. Invalid conversation IDs are handled safely with 400 Bad Request
28. Password hashes and authentication tokens never appear in messaging responses

---

## 📦 Building for Production

To create an optimized production build of the frontend:

```bash
npm run build:frontend
```

To run the backend in standard production mode:

```bash
npm run start:backend
```

To run the production smoke test suite against local or deployed backend:

```bash
cd backend
# Local test:
npm run smoke-test

# Live cloud test:
node src/scripts/smokeTest.js https://your-backend.onrender.com
```

---

## 🌐 Production Deployment Summary

PlaceMate is production-ready for deployment on modern cloud hosting platforms:

* **Database**: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (M0 Free Tier or higher, with Network Access `0.0.0.0/0` enabled for cloud runners).
* **Backend API**: [Render](https://render.com) Web Service (`backend/` root directory, `npm start`, Node environment, dynamic `PORT`).
* **Frontend SPA**: [Vercel](https://vercel.com) (`frontend/` root directory, Vite framework, `dist/` output, automatic rewrite routing via `vercel.json` and `_redirects`).
* **CORS & Cookies**: Credentials allowed with `SameSite: 'none'` and `Secure: true` in production HTTPS environments.

For step-by-step instructions with environment variable tables, Atlas user configuration, initial admin provisioning, and troubleshooting, read [**DEPLOYMENT.md**](./DEPLOYMENT.md).
