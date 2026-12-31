# Property Management

Local network property records app. See `plan.md` for the build plan and `CLAUDE.md` for working rules.

## Set up

1. Install Node.js 22.22 or newer and MongoDB.
2. In this folder, run `npm install`.
3. Copy `server/.env.example` to `server/.env` and set `JWT_SECRET`.


## Try the frontend

The frontend runs on sample data for now; there is no backend yet.

1. Run `npm run dev -w client`.
2. Open `http://localhost:5173`.
3. Log in with `morgan` / `demo-pass-admin` (admin) or `casey` / `demo-pass-user` (regular user).

These accounts exist only in the sample data. Changes are lost when you refresh the page.

`npm run dev`, `build` + `start` and `npm test` for the server will work once the backend is written.
