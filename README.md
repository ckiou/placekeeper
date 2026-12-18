# Place Keeper

Property management platform for a New Zealand holiday-home business. See `docs/SCOPE.md` for the full scope.

**Current stage:** a static preview of the public website for design approval. There's no database or login yet. The full setup guide arrives with Milestone 1.

## Run the website preview

You need Node.js 20 or later.

```bash
npm install      # first time only: downloads the project's libraries
npm run dev      # starts a local web server that reloads as files change
```

Then open http://localhost:3000.

## Checks

```bash
npm run lint       # code style and common mistakes
npm run typecheck  # TypeScript type checking
npm run build      # production build
```
