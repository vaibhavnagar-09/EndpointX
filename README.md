# EndpointX

**Test. Trace. Monitor. Optimize.**

EndpointX is a full-stack MERN web application for testing REST APIs, organizing saved requests, viewing execution history, and monitoring endpoint uptime and reliability. It combines the basic features of an API testing tool (like Postman) and an uptime monitor in one clean dashboard.

---

## Features and Functionality

- **Authentication** — Sign up, log in, and log out using JWT stored in an `httpOnly` cookie with `bcryptjs` password hashing.
- **Dashboard** — Shows total API requests, successful vs failed counts, average response time, 7-day uptime, latency chart, and recent activity.
- **API Testing Workspace** — Send `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` requests with custom headers, query params, and JSON body (with a format button). Inspect status code, response time, response size, headers, and JSON body.
- **Large Response Preview** — Streams responses up to 2 MB so large APIs return a safe truncated preview instead of crashing the server.
- **Collections** — Create, edit, and delete collections to organize saved requests and reopen them in one click.
- **Request History** — Keeps past executions for 30 days, hides sensitive headers (like `Authorization` and `X-API-Key`), supports filtering/search, and lets you reopen old requests.
- **Scheduled Monitoring** — Create monitors using `node-cron` (every 1, 5, 10, 15, 30, or 60 minutes). Pause, resume, run manually, or delete monitors.
- **Endpoint Reliability Score (0–100)** — A simple EndpointX score based on recent checks (availability, response speed, last 10 checks, and error type). Shows `Calibrating` until at least 5 checks exist. *(Project-defined metric, not an industry standard.)*
- **Health Timeline** — Shows green (ok), amber (slow), red (failed/timeout), and gray dashed bars (missing data gaps). Click any bar to view check details.
- **Analytics & Insights** — Displays response time trends, check outcome distribution, endpoint latency comparison, slowest APIs, most failing APIs, and recent slowdown alerts.
- **Basic SSRF Security** — Only allows `http://` and `https://`, blocks `localhost`, private IPs (`10.x`, `172.16.x`, `192.168.x`), and cloud metadata IPs (`169.254.169.254`), pins the checked IP to help prevent DNS rebinding, re-checks redirects (max 4), and limits timeouts and response sizes.

---

## Technologies Used

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express 5, Mongoose, Axios, `node-cron`, Zod, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `ipaddr.js`, Helmet, CORS, `express-rate-limit`, Morgan
- **Database:** MongoDB Atlas
- **Development Tools:** VS Code, Code0 (CodeZero by Frigga Labs), Postman, Git & GitHub

---

## Application Architecture

EndpointX uses a 3-tier MERN architecture. The frontend never calls target APIs directly — it sends requests to the Express backend, which validates the URL, calls the target API safely, saves metadata to MongoDB Atlas, and sends the response back.

```text
React + Vite Frontend (http://localhost:5173)
        │  REST API (/api/v1) with httpOnly JWT cookie
        ▼
Express.js Backend (http://localhost:5000)
  Routes → Middleware (auth, validate, rateLimit) → Controllers
        │
  Services
   ├── ssrfGuard.js           (URL & IP checks, DNS pinning)
   ├── httpExecutor.js        (outbound requests, redirects, 2 MB stream cap)
   ├── monitorScheduler.js    (node-cron jobs)
   ├── reliabilityService.js  (0–100 score calculation)
   └── analyticsService.js    (MongoDB aggregations)
        │
        ├──► MongoDB Atlas (User, Collection, SavedRequest,
        │                   RequestHistory, Monitor, MonitorCheck)
        └──► External Public HTTP/HTTPS APIs
```

### Project Structure

```text
EndpointX/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # UI, layout, tester, monitoring, charts
│       ├── context/         # AuthContext
│       ├── pages/           # Landing, Login, Register, Dashboard, Workspace, etc.
│       ├── services/        # Axios API calls
│       └── utils/           # formatting helpers
├── server/                  # Express + Mongoose backend
│   ├── config/              # env.js, db.js
│   ├── controllers/         # request handlers
│   ├── middleware/          # auth, validation, rate limit, error handler
│   ├── models/              # 6 Mongoose models
│   ├── routes/              # /api/v1 route files
│   ├── services/            # executor, ssrf guard, cron, score, analytics
│   ├── utils/               # ApiError, asyncHandler, redact, validators
│   └── scripts/             # verifyCore.mjs unit check script
└── docs/
    ├── screenshots/         # README screenshots
    └── EndpointX.postman_collection.json
```

---

## Setup and Installation Instructions

### Prerequisites
- Node.js `v18+` and npm
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (make sure your current IP is added under **Network Access**)

### 1. Clone the repository
```bash
git clone https://github.com/vaibhavnagar-09/EndpointX.git
cd EndpointX
```

### 2. Install dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure environment variables
Copy the example env files:

**PowerShell (Windows):**
```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

**macOS / Linux:**
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Open `server/.env` and update your values:
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/endpointx?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_string_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
COOKIE_SAME_SITE=lax
```

Generate a random `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

*(Keep `server/.env` private — it is already ignored by `.gitignore`.)*

---

## Instructions to Run the Application

Open **two terminals**:

**Terminal 1 — Start Backend (`http://localhost:5000`):**
```bash
cd server
npm run dev
```
Wait until you see `MongoDB connected` and `Server running in development mode on http://localhost:5000`.

**Terminal 2 — Start Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

### Quick Test & Free APIs to Try
Run the backend security & score unit checks:
```bash
node server/scripts/verifyCore.mjs
```

For manual testing, import `docs/EndpointX.postman_collection.json` into Postman, or try these public URLs in **API Workspace** / **Monitoring**:
- `https://jsonplaceholder.typicode.com/posts`
- `https://jsonplaceholder.typicode.com/posts/1`
- `https://httpbin.org/get`
- `https://httpbin.org/delay/2`
- `https://httpbin.org/status/500`
- `https://api.apis.guru/v2/list.json` *(shows the 2 MB truncated preview)*
- `http://127.0.0.1:5000/api/v1/health` *(should be blocked with `403 SSRF_BLOCKED`)*

---

## Screenshots

### Login Page
![Login Page](docs/screenshots/login.jpg)

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### API Testing Workspace
![API Testing Workspace](docs/screenshots/workspace.png)

### Request History
![Request History](docs/screenshots/history.jpg)

### Endpoint Monitoring
![Endpoint Monitoring](docs/screenshots/monitoring.png)

### Analytics & Insights
![Analytics & Insights](docs/screenshots/analytics.png)

---

## AI Development Experience (Code0 / CodeZero)

During development in VS Code, I used **Code0 (CodeZero by Frigga Labs)** with its **Understand → Plan → Build** workflow alongside manual review and testing:

1. **Understand** — Asked Code0 to read the project structure, routes, and services before making changes so new code matched the existing setup.
2. **Plan** — Reviewed the proposed implementation steps and file changes before approving edits.
3. **Build & Verify** — Applied changes module by module (authentication, SSRF-safe request execution, collections/history, cron monitoring, analytics, and UI), checked the generated code manually, and tested endpoints with Postman, the browser, and `node server/scripts/verifyCore.mjs`.

*Note: Keep your actual prompts and observations from your own Code0 sessions below (replace with your real notes before final submission):*
- **What Code0 helped with most:** _(add your real example here, e.g., understanding backend flow, planning a feature, spotting edge cases)_
- **What I adjusted or fixed manually:** _(add your real example here, e.g., MongoDB Atlas IP error handling, large response streaming preview, UI theme/colors)_
- **What I learned:** _(add a short personal takeaway from building and debugging the project)_

---

## Known Limitations

- `node-cron` runs inside the single Express server process. Multiple server instances would run duplicate checks, and stopping/sleeping the server leaves gaps in the Health Timeline.
- Does not support GraphQL, gRPC, WebSockets, or file uploads yet.
- Environment Management (Dev / Staging / Production variables) is left for future improvement.
