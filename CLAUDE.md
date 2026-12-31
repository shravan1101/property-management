# Property Management

A property records app that runs on one Windows PC and is used by other devices on the same Wi-Fi.

Read `plan.md` (phases, data models, API) before starting work, and `Design.md` before any UI work. `design/` holds the approved-for-reference HTML and CSS; `design/index.html` lists every page and state. `design/preview.js` only drives the preview and is not app code.

## Rules that don't change

- No cloud database, cloud storage, Firebase, external hosting, CDN, web font or remote API. The app must work with the internet disconnected.
- Never expose the app to the public internet. The server listens on `0.0.0.0:5000`; MongoDB stays on `127.0.0.1`.
- Admin pages and admin APIs are both protected. Hiding a button is not a permission check.
- Passwords are stored only as bcrypt hashes and never returned by the API or logged.
- Media is served only through the authorised API route, never as a public static folder.
- Secrets live in `server/.env`, which is never committed or read into chat. Add new settings to `server/.env.example`.
- `server/uploads/` and `backups/` hold real user data. Don't delete or overwrite anything there without asking.

## Layout

- `client/`: React, Vite, Tailwind (npm workspace)
- `server/`: Express, Mongoose (npm workspace)
- `scripts/`: Windows firewall, backup and restore

## Commands (run from the project root)

- `npm install`: everything
- `npm run dev`: API on port 5000 and Vite on 5173
- `npm run build`, then `npm start`: how it runs on the network
- `npm test`, `npm run lint`
- `npm run create-admin`: make the first admin

The source files these scripts point to may not exist yet; check `plan.md` for the current phase.

## Conventions

- JavaScript with ES modules on both sides. No TypeScript.
- Add a dependency to its workspace: `npm install <name> -w client` or `-w server`.
- Don't add a price or rent field unless the user asks for it.
