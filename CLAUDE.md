# Property Management

A property records app that runs on one Windows PC and is used by other devices on the same Wi-Fi.

Read `plan.md` (phases, data models, API) before starting work, and `Design.md` before any UI work. `design/` holds the approved-for-reference HTML and CSS; `design/index.html` lists every page and state. `design/preview.js` only drives the preview and is not app code.

## Rules that don't change

- No cloud database, cloud storage, Firebase, external hosting, CDN, web font or remote API. The app must work with the internet disconnected.
- Never expose the app to the public internet. The server listens on `0.0.0.0:5000`; MongoDB stays on `127.0.0.1`.
- Admin pages and admin APIs are both protected. Hiding a button is not a permission check.
- Passwords are stored only as bcrypt hashes (cost 12, 10 characters to 72 bytes) and never returned by the API or logged. Always hash with `hashPassword` in `server/lib/users.js`.
- Media is served only through the authorised API route, never as a public static folder.
- Secrets live in `server/.env`, which is never committed or read into chat. Add new settings to `server/.env.example`.
- `server/uploads/`, `backups/` and the `property_management` database hold real user data. Don't delete or overwrite anything there without asking, and never test against them.

## Layout

- `client/`: React, Vite, Tailwind (npm workspace)
- `server/`: Express, Mongoose (npm workspace)
- `scripts/`: Windows firewall, backup and restore

How it fits together:
- Pages get data only through `client/src/api/index.js`. Property type and status lists are in both `client/src/api/constants.js` and `server/config/constants.js`; change them together.
- With `npm start`, Express serves the API and the built site (`client/dist`) on port 5000. With `npm run dev`, Vite serves the site on 5173 and passes `/api` to port 5000.
- Login is a JWT signed with HS256 in an httpOnly cookie, plus a CSRF token sent with every change (`server/middleware/auth.js`). Raising a user's `tokenVersion` signs them out everywhere.
- Checks that must hold while data changes (last admin, owner with properties, uploads) run inside `oneAtATime` in `server/lib/lock.js`. This relies on there being one server process.
- `toPublic()` on each model decides what the API returns. New fields stay private until added there.
- A new collection must also be added to `COLLECTIONS` in `server/lib/backup.js`, or it won't be backed up.
- The security policy in `server/middleware/security.js` blocks anything loaded from another site. It allows the inline theme script in `client/index.html` by a fingerprint read at startup, so restart `npm start` after changing that script and rebuilding.

Themes:
- Light, Dark and Warm, plus Match device (light or dark). Each person's choice is saved in their browser.
- Colours are tokens at the top of `client/src/index.css`. Use the tokens, never hex values, in components. A new colour token needs a value that works in all three themes.
- Warm uses the user's own colours: headings `#452829`, body text `#57595B`, background `#F3E8DF`, cards `#E8D1C5`. Don't change these without asking.

## Commands (run from the project root)

- `npm install`: everything
- `npm run dev`: API on port 5000 and Vite on 5173
- `npm run build`, then `npm start`: how it runs on the network. Rebuild after client changes.
- `npm test`, `npm run lint`: tests create and drop their own databases
- `npm run backup`, `npm run restore`: records, photos and videos

For the user to run, not Claude: `npm run setup-env`, `npm run create-admin`, `npm run restore` and `npm run firewall` (they change secrets, accounts, real data or Windows settings).

## Checking work

- After client changes, open the running site in a browser, in every theme if colours changed. A dev server that is already running can keep a half-saved file and show a blank page; restart it.
- To try the real server, use a throwaway database, port and upload folder through environment variables, then remove them.

## Conventions

- JavaScript with ES modules on both sides. No TypeScript.
- Add a dependency to its workspace: `npm install <name> -w client` or `-w server`.
- Commit locally as you go. Push to GitHub only when the user asks.
- Don't add a price or rent field unless the user asks for it.
