# PlaceMate — Production Deployment Guide

This guide details the complete, step-by-step production deployment strategy for **PlaceMate**, a full-stack MERN campus placement management platform.

---

## 1. Project Architecture Overview

PlaceMate consists of two decoupled application tiers:

* **Backend API Tier (`/backend`)**:
  * Node.js + Express (ES Modules)
  * Mongoose ODM with MongoDB
  * JWT authentication stored in HTTP-only, Secure cross-site cookies
  * Production port automatically bound to `process.env.PORT`
  * Health check available at `GET /api/health`
* **Frontend SPA Tier (`/frontend`)**:
  * React 19 + Vite + Tailwind CSS v4
  * React Router v7 with role-based route guards
  * Axios API client configured with `withCredentials: true` and dynamic `import.meta.env.VITE_API_URL`
  * Single Page Application (SPA) routing with rewrite rules (`vercel.json` and `_redirects`)

---

## 2. Recommended Production Hosting Services

| Component | Recommended Host | Free / Starter Tier Support | Notes |
|---|---|---|---|
| **Database** | **MongoDB Atlas** | Yes (M0 Free Tier) | Fully managed cloud database with SSL and automated replica sets |
| **Backend API** | **Render** (or Railway / DigitalOcean) | Yes (Web Service Tier) | Automatic HTTPS, native Node.js support, zero-configuration port binding |
| **Frontend SPA** | **Vercel** (or Netlify / Cloudflare Pages) | Yes (Hobby Tier) | Global CDN, instant cache invalidation, automated preview builds |

---

## 3. Step 1: Database Setup on MongoDB Atlas

1. **Create an Account & Cluster**:
   * Visit [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and register.
   * Create a free **M0 Sandbox** cluster in your preferred geographic cloud region (e.g., AWS / GCP Mumbai or US-East).
2. **Configure Database Credentials**:
   * Navigate to **Security → Database Access**.
   * Click **Add New Database User**.
   * Choose **Password Authentication** and set:
     * Username: `placemate_prod_user`
     * Password: *Generate a strong, 24+ character password*.
     * Role: `Read and write to any database`.
3. **Configure IP Access Whitelist**:
   * Navigate to **Security → Network Access**.
   * Click **Add IP Address**.
   * Choose **Allow Access from Anywhere (`0.0.0.0/0`)** since cloud hosts like Render and Vercel use dynamic outbound IP addresses.
4. **Obtain Connection String**:
   * Navigate to **Deployment → Databases → Connect**.
   * Choose **Drivers → Node.js**.
   * Copy the connection string format:
     ```
     mongodb+srv://placemate_prod_user:<db_password>@<cluster>.mongodb.net/placemate?retryWrites=true&w=majority
     ```
   * Replace `<db_password>` with your actual password and save for Step 2.

---

## 4. Step 2: Deploy Backend API (e.g., Render)

1. **Create a New Web Service**:
   * Log into [Render](https://render.com) and click **New + → Web Service**.
   * Connect your GitHub / GitLab repository containing PlaceMate.
2. **Configure Service Settings**:
   * **Name**: `placemate-api`
   * **Root Directory**: `backend`
   * **Environment**: `Node`
   * **Build Command**: `npm install`
   * **Start Command**: `npm start` *(runs `node src/server.js`)*
3. **Configure Environment Variables**:
   Under **Environment Variables**, add the following:

   | Variable | Value | Purpose |
   |---|---|---|
   | `NODE_ENV` | `production` | Enables Secure HttpOnly SameSite=None cookies and hides debug stack traces |
   | `MONGODB_URI` | `mongodb+srv://placemate_prod_user:***@cluster.mongodb.net/placemate?retryWrites=true&w=majority` | Atlas connection string |
   | `JWT_SECRET` | *Strong random 32+ character key* (e.g. run `openssl rand -base64 32`) | Used to cryptographically sign authentication tokens |
   | `JWT_EXPIRES_IN` | `7d` | Token expiration duration |
   | `CLIENT_URL` | `https://your-frontend-app.vercel.app` *(update once frontend is deployed)* | CORS permitted origin for credentialed requests |

4. **Deploy and Verify**:
   * Click **Create Web Service**.
   * Once build completes, note your assigned URL (e.g., `https://placemate-api.onrender.com`).
   * Verify health in your browser:
     ```
     https://placemate-api.onrender.com/api/health
     ```
   * Expected response:
     ```json
     {
       "status": "OK",
       "service": "PlaceMate API",
       "uptime": 12.4,
       "timestamp": "2026-10-27T17:15:00.000Z",
       "environment": "production",
       "database": "connected"
     }
     ```

---

## 5. Step 3: Deploy Frontend SPA (e.g., Vercel)

1. **Import Project into Vercel**:
   * Log into [Vercel](https://vercel.com) and click **Add New → Project**.
   * Select your PlaceMate repository.
2. **Configure Framework & Root Directory**:
   * **Framework Preset**: `Vite`
   * **Root Directory**: Click *Edit* and select `frontend`.
   * **Build Command**: `npm run build`
   * **Output Directory**: `dist`
3. **Configure Environment Variables**:
   Under **Environment Variables**, add:

   | Variable | Value | Purpose |
   |---|---|---|
   | `VITE_API_URL` | `https://placemate-api.onrender.com/api` | Directs Axios API calls to the production backend |

4. **Deploy**:
   * Click **Deploy**.
   * Once built, Vercel provides your live frontend URL (e.g., `https://placemate.vercel.app`).
5. **Update Backend CORS (`CLIENT_URL`)**:
   * Return to your Render backend dashboard.
   * Update `CLIENT_URL` to match your Vercel URL: `https://placemate.vercel.app` *(no trailing slash!)*.
   * Render will automatically redeploy with the updated CORS policy.

---

## 6. Step 4: Provision the Initial Administrator Account

Because PlaceMate strictly blocks public registration for administrative roles, the initial placement coordinator account must be provisioned via the secure CLI script:

On Render, open the service **Shell** tab (or via SSH) and run:

```bash
node src/scripts/createAdmin.js "Campus Placement Director" "admin@university.edu" "SuperSecurePass2026!"
```

Expected output:
```
✅ Administrator account created successfully:
   ID:    671e...
   Name:  Campus Placement Director
   Email: admin@university.edu
   Role:  admin
```

---

## 7. Cross-Domain Cookie & CORS Configuration Details

PlaceMate implements secure session cookies. When the frontend and backend reside on different domains (e.g. `*.vercel.app` and `*.onrender.com`), browsers enforce third-party cookie restrictions:

1. **HTTPS Enforcement**: In `production`, cookies are configured with `secure: true`. Both frontend and backend **must** be served over HTTPS.
2. **SameSite Policy**: In `production`, cookies use `SameSite: 'none'`. This permits cookies to be attached to cross-domain AJAX requests.
3. **CORS Credentials**: The backend configures `cors({ origin: allowedOrigins, credentials: true })`, and Axios configures `withCredentials: true`.
4. **Origin Match**: The `CLIENT_URL` on the backend must exactly match the frontend protocol, domain, and port without a trailing slash (e.g. `https://placemate.vercel.app`).

---

## 8. File and Resume Storage Considerations

In PlaceMate, candidate profiles and job applications store resume references as structured metadata and cloud URLs:
```javascript
resume: {
  url: "https://drive.google.com/...",
  originalName: "Candidate_Resume.pdf",
  uploadedAt: ISODate()
}
```

* **Stateless Cloud Hosting**: Render and serverless platforms have ephemeral disk storage. Never store user-uploaded files on local disk in a containerized production environment.
* **Recommended Managed Storage**: To support direct file binary uploads in the future, integrate **AWS S3**, **Cloudinary**, or **Google Cloud Storage** using signed URLs.

---

## 9. Production Smoke-Test Execution

To verify end-to-end functionality of your deployed system, run the automated smoke test script:

```bash
cd backend
node src/scripts/smokeTest.js https://placemate-api.onrender.com
```

The smoke test checks:
1. `GET /api/health` connectivity and database status
2. Student registration and login session creation
3. Recruiter registration and login session creation
4. Role-based route authorization guards
5. Public job retrieval
6. Candidate eligibility matching
7. Application submission
8. Notification retrieval
9. Direct messaging conversation retrieval
10. Logout and token invalidation

---

## 10. Troubleshooting Common Cloud Deployment Issues

### Issue 1: CORS Blocked Error in Browser Console
* **Symptom**: `Access to XMLHttpRequest at '...' from origin '...' has been blocked by CORS policy`.
* **Fix**: Ensure `CLIENT_URL` in backend environment matches the frontend origin exactly (no trailing slash). If using multiple domains, comma-separate them: `https://app.com,https://staging.app.com`.

### Issue 2: Session Cookie Not Set / Immediate 401 on Next Request
* **Symptom**: User logs in successfully, but immediate redirect to dashboard returns 401.
* **Fix**: Ensure `NODE_ENV=production` is set on the backend. When `NODE_ENV=production`, cookies use `SameSite=None; Secure`. If accessed over plain `http://`, the browser will discard `SameSite=None` cookies.

### Issue 3: 404 Not Found on Page Refresh
* **Symptom**: Visiting `https://placemate.vercel.app` works, but refreshing `https://placemate.vercel.app/jobs` returns a 404.
* **Fix**: Ensure `vercel.json` (for Vercel) or `_redirects` (for Netlify/Render) is present in the frontend root/public directory.

### Issue 4: MongoDB Connection Timeout (`MongooseServerSelectionError`)
* **Symptom**: Backend logs show `MongoServerSelectionError: connection timed out`.
* **Fix**: Check MongoDB Atlas **Network Access**. Ensure `0.0.0.0/0` is whitelisted. Verify database user credentials in `MONGODB_URI`.
