# Vigha — Real Estate Platform

A college-level real-estate web app with three roles (Buyer, Broker, Admin). React + Vite frontend, Express + MySQL backend, JWT authentication, automated buyer↔property matching, multi-language support (English / हिन्दी / ગુજરાતી), and an admin panel.

## Stack

| Layer    | Tech |
|----------|------|
| Frontend | React 18, Vite 5, React Router 6, Material UI, custom React Context i18n |
| Backend  | Node.js, Express 4, MySQL 2 (`mysql2/promise`), bcrypt, jsonwebtoken, multer, nodemailer |
| Database | MySQL / MariaDB (XAMPP works) |

## Prerequisites

- **Node.js 18+** and **npm** — `node -v && npm -v`
- **MySQL 5.7+ or MariaDB 10+** running on `localhost:3306`. The easiest setup is XAMPP — start the **MySQL** module from the XAMPP Control Panel.

## First-time setup (run once)

> Commands use absolute Windows paths so they paste cleanly into PowerShell from any starting directory.

```powershell
# 1. Start XAMPP, click "Start" on the MySQL row.

# 2. Install all deps (frontend + backend in one go — postinstall handles the backend).
cd D:\Vigha_React\vigha
npm install

# 3. Create the backend env file.
cd D:\Vigha_React\vigha\backend
copy .env.example .env
# Edit .env only if your MySQL has a password (XAMPP default is empty).

# 4. Create database, tables, and admin account.
cd D:\Vigha_React\vigha
npm run setup

# 5. (Recommended) seed 50+ realistic records for demo.
npm run seed
```

You now have:

```
Admin:  admin@vigha.com    /  admin123
Broker: rajesh@broker.com  /  password123    (and priya@broker.com)
Buyer:  arjun@buyer.com    /  password123    (and kavita@buyer.com)
```

## Run the project — ONE command

```powershell
cd D:\Vigha_React\vigha
npm run dev
```

That's it. This single command starts both the backend (Express on :5000) and the frontend (Vite on :5173) in the same terminal, with output prefixed `[BE]` / `[FE]`. Press `Ctrl+C` once to stop both.

Then open **<http://localhost:5173>** in your browser.

You should see something like:

```
[BE] ✅ MySQL Connected Successfully
[BE] 🚀 Vigha Backend running on http://localhost:5000
[FE] VITE v5.x  ready in 400 ms
[FE] ➜  Local:   http://localhost:5173/
```

### Troubleshooting

- **`EADDRINUSE: address already in use :::5000`** — another backend is already running (probably from a previous PowerShell window). Find and close that window, or run `taskkill /F /IM node.exe` to kill all Node processes, then re-run `npm run dev`.
- **`Cannot reach the server`** toast in the browser — the backend isn't running or MySQL isn't started. Check the `[BE]` lines in the terminal for errors.
- **Visiting http://localhost:5000 shows JSON, not the app** — that's correct. Port 5000 is the API. Open **<http://localhost:5173>** for the actual app.
- **`util._extend` deprecation warning** — harmless Node 24 warning emitted by npm itself, nothing to fix on our end.

## Test accounts (after running `npm run seed`)

All seeded passwords are `password123` (bcrypt-hashed in the DB).

| Role   | Email                    |
|--------|--------------------------|
| Admin  | `admin@vigha.com` (`admin123`) |
| Broker | `broker1@vigha.com` (and broker2, broker3, broker4) |
| Buyer  | `buyer1@vigha.com` (and buyer2..buyer5) |

## Project layout

```
vigha/
├── README.md                ← you are here
├── package.json             ← frontend
├── vite.config.js           ← proxies /api and /uploads to :5000
├── backend/
│   ├── .env / .env.example
│   ├── server.js            ← Express entry (port 5000)
│   ├── setup.js             ← create DB, tables, admin
│   ├── seed.js              ← demo data
│   ├── schema.sql           ← reference DDL (use setup.js to actually install)
│   ├── config/db.js         ← MySQL pool
│   ├── routes/              ← auth, properties, requests, matches, admin
│   ├── controllers/         ← business logic
│   ├── middleware/auth.js   ← verifyToken, isAdmin, isBroker
│   ├── middleware/upload.js ← multer config (2 MB / 5 files / image/*)
│   ├── utils/{validate,email}.js
│   └── uploads/properties/  ← user-uploaded property photos (gitignored)
└── src/
    ├── App.jsx, main.jsx
    ├── routes/AppRoutes.jsx ← all pages + role-based guards
    ├── components/
    │   ├── Navbar, BottomNav
    │   ├── PrivateRoute     ← role check
    │   ├── LocationSelect   ← cascading State→District→Taluka→Village
    │   └── Toast, Card, Footer, CircularProgress
    ├── context/
    │   ├── AuthContext      ← user + JWT in localStorage
    │   ├── LanguageContext  ← en / hi / gu, dot-path t()
    │   └── ThemeContext     ← dark mode (persisted)
    ├── data/locationData.js ← location hierarchy (Gujarat / Rajasthan / Maharashtra)
    ├── locales/{en,hi,gu}.json
    ├── pages/               ← LanguageSelect, RoleSelection, Auth, Dashboard,
    │                          BuyStep1-4, SellStep1-4, Matches, MyProperties,
    │                          Profile, Settings, AdminPanel
    ├── services/api.js      ← centralized fetch wrapper, attaches Bearer token
    └── styles/              ← per-page CSS files + global.css + variables.css
```

## What each role can do

| Capability                        | Buyer | Broker | Admin |
|-----------------------------------|:-----:|:------:|:-----:|
| Browse properties / matches       |  ✓    |   ✓    |  ✓    |
| Submit buy request (4-step form)  |  ✓    |   ✓    |  ✓    |
| List property (4-step + photos)   |       |   ✓    |  ✓    |
| Edit / delete own property        |       |   ✓    |  ✓    |
| Hide / unhide / mark sold any property |  |        |  ✓    |
| View all users + activity logs    |       |        |  ✓    |
| Change own password               |  ✓    |   ✓    |  ✓    |
| Switch language / theme           |  ✓    |   ✓    |  ✓    |

## Matching algorithm

Runs automatically every time a property is added or a buy request is created.

| Criterion        | Weight |
|------------------|:------:|
| Location overlap |  50    |
| Budget contains property price |  25    |
| Same land type   |  25    |
|                  | **100** |

Only matches with `score > 0` are stored in the `matches` table.

## Photo upload

- Field name: `images`, multipart upload to `POST /api/properties/upload`.
- Limits: **2 MB per file, 5 files per upload, JPG / PNG / WEBP only**.
- Files are saved to `backend/uploads/properties/` with timestamp + random filename.
- The handler returns `{ urls: ['/uploads/properties/...'] }`. The Sell flow stores the comma-joined list in `properties.images` and renders the first as a thumbnail in lists.

## Optional email notifications

Welcome and "match found" emails are wired through Nodemailer but disabled by default. To enable, fill in `EMAIL_USER` and `EMAIL_PASS` in `backend/.env` with a Gmail address and a Google App Password. If left blank the backend silently skips email sending — everything else works.

## Environment variables (`backend/.env`)

| Variable      | Default          | Notes |
|---------------|------------------|-------|
| `PORT`        | `5000`           | Vite proxy in `vite.config.js` expects this. |
| `DB_HOST`     | `localhost`      |       |
| `DB_USER`     | `root`           |       |
| `DB_PASSWORD` | *(empty)*        | Set if MySQL has one. |
| `DB_NAME`     | `vigha_db`       |       |
| `JWT_SECRET`  | sample           | Use a long random string in any non-demo deployment. |
| `EMAIL_USER`  | *(empty)*        | Optional Gmail for welcome / match emails. |
| `EMAIL_PASS`  | *(empty)*        | Gmail App Password (not your normal password). |

## Common issues

- **`Cannot connect to MySQL`** — start the MySQL service (or open XAMPP and click **Start** next to MySQL).
- **`Email already registered` on first login** — that admin already exists; just log in with `admin@vigha.com` / `admin123`.
- **Frontend can't reach backend** — make sure the backend is running on port 5000. The Vite dev server proxies `/api` and `/uploads` there.
- **Uploaded image 404** — confirm the file exists in `backend/uploads/properties/`. The frontend hits the URL through the Vite proxy in dev.
- **Want to start fresh** — drop and recreate the DB:
  ```sql
  DROP DATABASE vigha_db;
  ```
  Then re-run `npm run setup` (and optionally `npm run seed`).

## Build for production (optional)

```bash
cd vigha
npm run build           # outputs static assets to dist/
```

Serve `dist/` with any static server (or behind nginx). The backend stays a separate Node process.



