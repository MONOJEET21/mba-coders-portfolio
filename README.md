# MBA CoDeRs — Team Portfolio

A React + Vite portfolio with a production-oriented Express API, MongoDB Atlas content storage, JWT-protected admin access, and Cloudinary image uploads.

## What is included
- The newly supplied team-award photo is the homepage hero image and team banner by default.
- Public site reads the current portfolio content from MongoDB.
- `/admin` is protected by server-side email/password verification and an 8-hour JWT.
- Admin can edit the about section, members, projects, achievements, gallery and services.
- Admin image uploads go through the API to Cloudinary; Cloudinary secrets never reach the browser.
- MongoDB persists the published content across devices and visitors.

## Local setup

### 1. Frontend
```bash
npm install
cp .env.example .env.local
npm run dev
```
Set `VITE_API_URL=http://localhost:5000` in `.env.local`.

### 2. Backend
```bash
cd server
npm install
cp .env.example .env
```
Fill in all values in `server/.env`. Generate a bcrypt password hash after installing server dependencies:
```bash
node -e "require('bcryptjs').hash('YOUR_STRONG_PASSWORD',12).then(console.log)"
```
Paste the result into `ADMIN_PASSWORD_HASH`. Generate a JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Then run:
```bash
npm start
```
The frontend runs on Vite's default port 5173; the API runs on port 5000.

## MongoDB Atlas setup
1. Create a free MongoDB Atlas cluster.
2. Create a database user with a strong password.
3. In Network Access, allow your backend host (for a quick initial test you can temporarily use `0.0.0.0/0`; restrict it later where possible).
4. Copy the Node.js connection string and set `MONGODB_URI`, replacing the username/password and database name. URL-encode special characters in the database password.

## Cloudinary setup
1. Create a Cloudinary account.
2. Open Dashboard → API Environment variable / Product Environment Credentials.
3. Copy Cloud Name, API Key and API Secret into the backend environment variables.
4. Uploads are stored in the `mba-coders` folder and automatically optimized.

## Deploy

### Backend on Render
- Push this repository to GitHub.
- In Render, create a Blueprint from the repository (`render.yaml`) or create a Web Service manually.
- If creating manually: Root Directory `server`, Build Command `npm install`, Start Command `npm start`.
- Add the environment values from `server/.env.example`. Set `CLIENT_ORIGIN` to the exact deployed Vercel origin, e.g. `https://your-project.vercel.app`.
- Copy the deployed API URL, e.g. `https://mba-coders-api.onrender.com`.

### Frontend on Vercel
- Import the same repository into Vercel.
- Framework: Vite; Root Directory: repository root; Build Command: `npm run build`; Output Directory: `dist`.
- Add `VITE_API_URL` with the Render API URL (no trailing slash), then redeploy.
- Add the final Vercel origin to Render's `CLIENT_ORIGIN` and redeploy the API.

## Admin access
Open `https://YOUR-DOMAIN/admin` and sign in with `ADMIN_EMAIL` and the original password whose bcrypt hash is stored in `ADMIN_PASSWORD_HASH`. Do not commit `.env` files or put secrets in `VITE_*` variables.

## Important deployment notes
- A real MongoDB Atlas URI, Cloudinary credentials, admin password hash, and deployment domains must be supplied by the account owner. This repository cannot connect to those private accounts without those values.
- Change the initial content and confirm all claims/links before publishing.
- Keep MongoDB network access restricted and rotate credentials if they are exposed.
