# Flowchart Assessment Frontend

React and Vite interface for the Flowchart Assessment API. Provides student
registration, timed assessments, image submissions, and admin assessment and
submission review panels.

## Requirements

- Node.js 20+
- The backend API running at http://localhost:8000

## Setup and development

```sh
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` in `.env` to the backend origin (default:
`http://localhost:8000`). Open http://localhost:5173. Vite proxies `/api`
requests to that backend.
Students can create their own accounts from the sign-in page; administrators
are created with the backend seed command.

## Production build

```sh
npm run build
npm run preview
```

Configure the production reverse proxy to send `/api` requests to the backend.
