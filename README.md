# Place Keeper

Property management platform for a New Zealand holiday-home business. See `docs/SCOPE.md` for the full scope.

**Current stage:** a static preview of the public website (modern, minimal design) for approval. There's no database or login yet. The full setup guide arrives with Milestone 1.

## Get the code

You need Node.js 20 or later and Git.

```bash
git clone https://github.com/ckiou/placekeeper.git   # first time only: downloads the project
cd placekeeper
```

`main` is the project's branch. To fetch the latest changes later, run this inside the project folder:

```bash
git pull
```

## Run the website preview

```bash
npm install      # first time, and after `git pull` if package.json changed: downloads the project's libraries
npm run dev      # starts a local web server that reloads as files change
```

Then open http://localhost:3000.

## Checks

```bash
npm run lint       # code style and common mistakes
npm run typecheck  # TypeScript type checking
npm run build      # production build
```

## Branches and deployment

- `main` is the default branch and holds the current version of the site.
- Vercel deploys `main` as the live (production) site. Any other branch pushed to GitHub gets its own preview link.
