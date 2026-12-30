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
requests to that backend during development.
Students can create their own accounts from the sign-in page; administrators
are created with the backend seed command.

## Production build

```sh
npm run build
npm run preview
```

For a deployed frontend, set `VITE_API_URL` in the frontend host's build
environment to the backend origin (for example,
`https://flowchart-backend-kdbw.onrender.com`) and rebuild. Set
`FRONTEND_ORIGINS` in the backend environment to the deployed frontend origin.
Separate frontend and backend domains require this CORS configuration.
