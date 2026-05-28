# SAS Travel Operations Demo

Client-ready MVP demo for SAS Travel / Transport & Travel Operations System.

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

## Checks

```bash
npm run lint
npm run build
```

## Vercel

This is a Vite React single-page app. `vercel.json` rewrites all routes to `index.html` so deep links such as `/app/command-center` and `/app/jobs/job-1001` work after deployment.

Suggested Vercel settings:

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
