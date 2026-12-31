# Property Management

Local network property records app. See `plan.md` for the build plan and `CLAUDE.md` for working rules.

## Set up

1. Install Node.js 22.22 or newer and MongoDB.
2. In this folder, run `npm install`.
3. Run `npm run setup-env`. It creates `server/.env` with a new secret.
4. Run `npm run create-admin` and choose your username and password.


## Run it

1. Run `npm run dev` and keep the window open. It starts the backend (port 5000) and the website (port 5173).
2. Open `http://localhost:5173` on this PC.
3. Log in with the account you made with `npm run create-admin`. Add other people on the Manage Users page.

If it says port 5173 or 5000 is already in use, it is already running in another window.

Details are saved in MongoDB on this PC (database `property_management`). Photos and videos are saved in `server/uploads/properties/`.

## Checks

- `npm test` runs the API tests. They use their own database, not your records.
- `npm run try-backend` adds one property from the terminal and shows where it was saved.
