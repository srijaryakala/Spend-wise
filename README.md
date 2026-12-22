# SpendWise

SpendWise is a full-stack personal finance tracker that helps people understand where their money goes. Users can securely record income and expenses, set monthly category budgets, review financial trends, and export reports. The React frontend communicates with a Node.js and Express API backed by MongoDB.

## Features and functionality

- Create an account, log in and out, edit profile details, change password, and delete an account.
- Manage personal expenses and income with search, filters, pagination, and edit/delete actions.
- Create monthly category budgets and track actual spending, remaining amounts, and budget status.
- Review dashboard summaries and monthly, yearly, category, and trend analytics based on saved records.
- Receive and manage budget and account notifications.
- Export transaction data as CSV and generate PDF financial reports.
- Save currency, theme, and notification preferences.
- Use protected pages and user-scoped API records; passwords are hashed and JWT sessions use HttpOnly cookies.
- Use the responsive interface with loading, error, and empty states.

## Technologies used

| Area | Technologies |
| --- | --- |
| Frontend | React 18, Vite, React Router, Axios, Recharts, Lucide React, Tailwind CSS |
| Backend | Node.js 20+, Express.js, Mongoose, express-validator, express-rate-limit |
| Database | MongoDB Atlas |
| Authentication and security | JWT, bcryptjs, HttpOnly cookies, CORS |
| Reports | CSV generation, PDFKit |
| Deployment configuration | Vercel (frontend), Render (API), MongoDB Atlas (database) |

## Application architecture

```text
Browser
  React pages and components
       | Axios requests with credentials (HttpOnly cookie)
       v
  Express API
       | validators -> auth middleware -> controllers/services
       v
  Mongoose models and aggregations
       v
  MongoDB Atlas
```

The client is organized into `src/pages`, reusable `src/components`, shared `src/context`, and Axios services in `src/api`. The API is in `backend/`, with routes, controllers, middleware, models, configuration, and services separated by responsibility. Private database queries use the authenticated user's ID, so clients cannot select another user's records by submitting a `userId`.

## Setup and installation

### Requirements

- Node.js 20 or later and npm.
- A MongoDB Atlas database (or a local MongoDB replica set for account-deletion transaction testing).
- Network access from the machine running the API to MongoDB.

### Configure the backend

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGO_URI` to your MongoDB connection string and set `JWT_SECRET` to a long random secret (at least 32 characters).
3. Keep real `.env` files out of Git. The repository ignores them.
4. Install backend dependencies:

   ```bash
   cd backend
   npm ci
   ```

### Configure the frontend

1. In the project root, copy `.env.example` to `.env` if the API is not running at its default URL.
2. Set `VITE_API_URL` to the API base URL, including `/api` (for example, `http://localhost:5000/api`).
3. Install frontend dependencies from the project root:

   ```bash
   npm ci
   ```

## Run the application

Open two terminals from the project root.

Terminal 1, start the API:

```bash
cd backend
npm start
```

The API uses `PORT` from `backend/.env` (default `5000`). Check its database connection at `http://localhost:5000/api/health`.

Terminal 2, start the React frontend:

```bash
npm run dev
```

Open the local URL Vite prints, normally `http://localhost:5173`. Register a user to access the protected finance pages. For automatic server restarts during backend development, `npm run dev` is also available from `backend/`.

## Short demonstration

1. Visit the landing page and create an account.
2. Open the dashboard to review the finance overview and current-month summary.
3. Add an expense and income item from Transactions; saved records update the lists and dashboard totals.
4. Set a monthly category budget and add spending in that category to see its utilization and status update.
5. Open Analytics to inspect monthly, yearly, category, and trend views. Export transactions as CSV or download a PDF report.

### Screenshots

| Landing page | Registration |
| --- | --- |
| <img src="docs/images/landing-page.png" alt="SpendWise landing page" width="480"> | <img src="docs/images/registration.png" alt="SpendWise registration page" width="480"> |

| Dashboard | Budgets |
| --- | --- |
| <img src="docs/images/dashboard.png" alt="SpendWise dashboard" width="480"> | <img src="docs/images/budgets.png" alt="SpendWise budgets page" width="480"> |

| Analytics |
| --- |
| <img src="docs/images/analytics.png" alt="SpendWise analytics page" width="640"> |

## API overview

Private endpoints require the authenticated HttpOnly cookie.

| Area | Routes |
| --- | --- |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET|PUT /api/auth/profile`, `PUT /api/auth/password`, `DELETE /api/auth/account` |
| Expenses | `GET|POST /api/expenses`, `GET|PUT|DELETE /api/expenses/:id` |
| Income | `GET|POST /api/income`, `GET|PUT|DELETE /api/income/:id` |
| Budgets | `GET|POST /api/budgets`, `GET|PUT|DELETE /api/budgets/:id` |
| Dashboard | `GET /api/dashboard` |
| Analytics | `GET /api/analytics/overview`, `/monthly`, `/yearly`, `/categories`, `/trends` |
| Notifications | `GET|POST /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id` |
| Reports | `GET /api/reports/csv`, `GET /api/reports/pdf` |

## Testing and build

With the backend running and connected to MongoDB, run the integration suite from `backend/`:

```bash
npm test
```

The suite creates uniquely named temporary users and checks authentication and validation, user isolation, expense/income/budget CRUD, budget calculations, analytics, notifications, CSV/PDF exports, profile preferences, password updates, logout, and account deletion. Temporary accounts are removed at the end. Set `API_URL` to test a different API port (PowerShell: `$env:API_URL='http://127.0.0.1:5001/api'; npm test`). Atlas or another replica set is needed for transaction-based account deletion. The suite avoids deliberately exhausting the shared per-IP login limiter, so it does not lock out local browser sign-ins.

From the project root, create a production frontend build with:

```bash
npm run build
```

There is no automated browser end-to-end or screenshot test suite. Responsive layouts and visual states should also be reviewed manually in a browser.

## AI development experience (Code0)

Code0 was used as an AI development assistant during iterative work on the existing SpendWise project. It helped inspect the existing frontend and backend structure, implement and connect features without replacing the established UI, and investigate failures using the available code and test output. Generated changes were reviewed and the integration suite and production frontend build were run to check the implementation.

Specific tasks where Code0 was used:

1. Implemented and connected user registration, login, JWT cookie sessions, authentication state, and protected routes.
2. Built authenticated expense, income, and budget APIs and wired the existing React pages and forms to MongoDB-backed data.
3. Added dashboard and analytics calculations, budget usage monitoring, and user-specific notification behavior.
4. Implemented CSV/PDF report downloads and account/profile settings, including password and account management.
5. Reviewed typography and color updates in the existing UI, then added and debugged an API integration test suite and documented its setup and known limitations.

## Deployment

The repository includes a Render blueprint (`render.yaml`) and Vercel configuration (`vercel.json`). The app still needs to be deployed and the final public URLs added below.

### 1. Prepare MongoDB Atlas

1. Create a database (for example, `spendwise`) and a dedicated database user with access only to it.
2. Copy the Atlas connection string and replace its placeholder password. URL-encode special characters in the password.
3. In Atlas Network Access, allow the API host to connect. Prefer the Render service's outbound IP addresses or static outbound IP option when available. Avoid broad network access where possible.
4. Keep the connection string private. Add it only as the Render `MONGO_URI` environment variable; do not place it in Vercel or frontend source.

### 2. Create the Vercel project and note its origin

1. Import this repository into Vercel and select the project root. `vercel.json` sets the Vite build command, `dist` output directory, and SPA route fallback.
2. Note the production origin Vercel assigns, such as `https://your-project.vercel.app` (without a trailing slash). This is needed by the API CORS configuration.
3. Add any custom production domain you plan to use and note its exact HTTPS origin as well.

### 3. Deploy the backend to Render

1. Create a Render Blueprint deployment from this repository, or create a Web Service with `backend` as its root directory. The included `render.yaml` sets `npm ci`, `npm start`, and `/api/health` as the health check.
2. Configure these environment variables in Render's service settings:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` (set by the blueprint) |
   | `MONGO_URI` | The private Atlas connection string |
   | `JWT_SECRET` | A generated random secret at least 32 characters long (the blueprint can generate it) |
   | `CLIENT_ORIGIN` | Exact frontend HTTPS origin(s), comma-separated, with no paths or trailing slash; for example `https://your-project.vercel.app,https://www.example.com` |
   | `PORT` | Leave unset; Render supplies this value |

3. Wait for deployment and confirm `https://<your-render-service>.onrender.com/api/health` returns HTTP 200 with `status: "ok"` and `database: "connected"`.

### 4. Connect and deploy the frontend

1. In Vercel Project Settings → Environment Variables, set `VITE_API_URL` to the Render API base URL ending in `/api`, for example `https://spendwise-api.onrender.com/api`.
2. Add it for the Production environment (and Preview too if preview deployments should use this API), then redeploy the frontend. Vite environment variables are embedded at build time.
3. Ensure the frontend's deployed origin exactly matches one of the origins in Render's `CLIENT_ORIGIN`. If using a custom domain, add its HTTPS origin there and redeploy the API.

### 5. Verify the deployment

- Open the deployed site and register a new test account, sign out, and sign in again.
- Add an expense, income record, and budget; refresh and confirm the records persist and the dashboard/analytics update.
- Check browser developer tools for failed API requests or CORS errors. Authentication uses credentialed requests and an HttpOnly, Secure cookie in production.
- Confirm each Vercel production or preview origin that needs access is explicitly allowed by the API. For reliable cross-site cookie behavior, use custom frontend and API domains under the same registrable domain when available.
- Run the backend integration suite against the deployed API only with a test database/account and take care not to use production financial data.

### Deployment URLs

Add the real URLs after deployment; no public deployment is currently configured by this project setup.

- Frontend: https://spend-wise-six-beta.vercel.app/
- API health: https://spendwise-api-zfg2.onrender.com/api/health
- Source repository: https://github.com/srijaryakala/Spend-wise

## Known limitations

- Integration tests require a running backend and reachable MongoDB instance.
- Account deletion uses a MongoDB transaction, so the database must support transactions (Atlas or a replica set).
- There is no automated browser end-to-end or screenshot suite.
- Production deployment and public demo URLs have not yet been completed.
