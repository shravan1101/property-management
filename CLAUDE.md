# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Property Management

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
- Pages get data only through `client/src/api/index.js`. Property type and status lists are in both `client/src/api/constants.js` and `server/config/constants.js`; change them together. A property type or status can also be custom text; `oneSpelling` in `server/lib/properties.js` keeps one spelling of each. Custom statuses have a grey dot (`statusClass`).
- Drop-downs use `<Select>` (`components/Select.jsx`), not `<select>`, so the open list follows the theme.
- With `npm start`, Express serves the API and the built site (`client/dist`) on port 5000. With `npm run dev`, Vite serves the site on 5173 and passes `/api` to port 5000.
- Login is a JWT signed with HS256 in an httpOnly cookie, plus a CSRF token sent with every change (`server/middleware/auth.js`). Raising a user's `tokenVersion` signs them out everywhere.
- `server/server.js` loads the settings and connects to MongoDB; `createApp(config)` in `server/app.js` builds the app without listening, so tests use the same one. Settings are read only in `server/config/env.js` and passed down as `config`.
- Every API error is a thrown `HttpError` (`server/middleware/errors.js`), sent as `{ message, fields? }`. `parse()` in `server/validation/parse.js` names each field after the last part of its path (`location.city` becomes `city`).
- Checks that must hold while data changes (last admin, owner with properties, uploads) run inside `oneAtATime` in `server/lib/lock.js`. This relies on there being one server process.
- Uploads wait in `uploads/tmp` (emptied at every server start), are checked by content, then move to `uploads/properties/PROP-0001/`. If saving the record fails, the new files are removed. Use `storeFiles` and `removeFiles` in `server/lib/media.js`.
- URLs and the API use the readable property ID (`PROP-0001`), not the MongoDB `_id`. It comes from a counter that only goes up, so IDs are never reused.
- `toPublic()` on each model decides what the API returns. New fields stay private until added there.
- When a model or a rule in `server/validation/` changes, update `server/demo/data.js` too. The demo is filled through the same checks (`server/lib/demo.js`), and everything that empties it goes through `assertDemo`.
- A new collection must also be added to `COLLECTIONS` in `server/lib/backup.js`, or it won't be backed up.
- The security policy in `server/middleware/security.js` blocks anything loaded from another site. It allows the inline theme script in `client/index.html` by a fingerprint read at startup, so restart `npm start` after changing that script and rebuilding.

Themes:
- Light, Dark and Warm, plus Match device (light or dark). Each person's choice is saved in their browser.
- Colours are tokens at the top of `client/src/index.css`. Use the tokens, never hex values, in components. A new colour token needs a value that works in all three themes. Yellow is for backgrounds and decoration only, never text.
- `design/styles.css` and `client/src/index.css` share their class names. Change a look in both, so the designs stay true.
- Warm uses the user's own colours: headings `#452829`, body text `#57595B`, background `#F3E8DF`, cards `#E8D1C5`. Don't change these without asking.
- Square corners and no shadows, in every theme.

Drawings and moving lines:
- `node design/make-art.mjs` draws the artwork for both `design/` and `client/src/assets/`. Change the script, not the SVG files.
- `client/src/components/landLines.js` is the moving line pattern, used through `Lines.jsx`. All lines share one clock and one pointer. Try settings in `design/pattern.html`, which uses its own copy, `design/lines.js`.
- The dashboard's welcome panel tells `AppShell` it is there (`useOutletContext`), so the lines run behind it. On other pages they turn back at the edge.

## Commands (run from the project root)

- `npm install`: everything
- `npm run dev`: API on port 5000 and Vite on 5173
- `npm run build`, then `npm start`: how it runs on the network. Rebuild after client changes.
- `npm test`, `npm run lint`: tests need MongoDB running, and create and drop their own databases. They cover the server only.
- One test file: `npm test -- tests/auth.test.js`
- One test by name: `node --test --test-name-pattern="part of the name" server/tests/auth.test.js` (npm doesn't pass that option on)
- `npm run backup`, `npm run restore`: records, photos and videos
- `npm run demo`: the app with made-up records on `http://127.0.0.1:5001`, in its own database and `server/uploads-demo/`. `-- --reset` refills it. Records are in `server/demo/data.js`.
- `npm run zip`: `property-management.zip` to give to someone, made from the last commit. It stops if a private-looking file is in git.

For the user to run, not Claude: `npm run setup-env`, `npm run create-admin`, `npm run restore`, `npm run try-backend` and `npm run firewall` (they change secrets, accounts, real data or Windows settings).

## Checking work

- After client changes, open the running site in a browser, in every theme if colours changed. A dev server that is already running can keep a half-saved file and show a blank page; restart it.
- `npm run demo` is a quick way to see full pages, but the user may have changes in it: don't reset it without asking.
- To try the real server, use a throwaway database, port and upload folder through environment variables, then remove them.

## Conventions

- JavaScript with ES modules on both sides. No TypeScript.
- Add a dependency to its workspace: `npm install <name> -w client` or `-w server`.
- Commit locally as you go. Push to GitHub only when the user asks.
- A property has one optional price in rupees (`price`, null until set). Don't add a rent field unless the user asks for it.
- Typed prices such as "45 L" or "1.2 cr" are read by `priceOf`, which is the same in `client/src/api/price.js` and `server/lib/price.js`; change them together. The API takes a number.
