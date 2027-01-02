# Property Management

Property records app that runs on one Windows PC. Other devices on the same Wi-Fi can use it in their browser. It needs no internet connection.

See `plan.md` for the build plan and `CLAUDE.md` for working rules.

## Set up (once)

Run these in PowerShell, in this folder.

1. Install Node.js 22.22 or newer and MongoDB Community Server.
2. `npm install`
3. `npm run setup-env` creates `server/.env` with a new secret.
4. `npm run create-admin` makes your admin account.
5. `npm run build` builds the website. Run it again whenever the website's code changes.
6. `npm run firewall` lets devices on your own Wi-Fi connect. It asks before each change. To undo the app's rule: `npm run firewall -- -Remove`.

## Use it

1. Run `npm start` and keep the window open. Press Ctrl+C to stop.
2. On this PC, open `http://localhost:5000`.
3. On a phone or another PC on the same Wi-Fi, open the "On other devices" address that `npm start` shows, for example `http://192.168.1.20:5000`.

Add other people on the Manage Users page. Everyone needs their own account.

The PC must be on and awake. To stop it sleeping: Settings > System > Power.

### If the address changes

The router can give the PC a new address. `npm start` always shows the current one. To keep it the same, reserve the PC's address in your router's DHCP settings.

## Try it with demo data

`npm run demo` opens a separate copy of the app with 40 made-up properties, at `http://127.0.0.1:5001`. It shows the accounts to log in with when it starts.

- It has its own database (`property_management_demo`) and photo folder (`server/uploads-demo/`), and never opens your real records. Both apps can be open at once.
- Your changes stay. To put the demo back as it was, stop it and run `npm run demo -- --reset`.
- Only this PC can open it. `npm run backup` doesn't include it.

## Give the project to someone

`npm run zip` makes `property-management.zip`, with the demo data in it. They start with `Open-the-Demo.md`.

Don't zip the folder yourself: that would include `server/.env` (your secret key) and `backups/` (your records and scrambled passwords). The command leaves those out, along with your photos. It also leaves out changes you haven't committed to git.

## Back up and restore

- `npm run backup` saves all records, photos and videos in a new folder inside `backups/`. It is safe while the app is running.
- `npm run backup -- "E:\Property backups"` saves to another place, such as an external drive. Do this regularly: a backup on the same drive is lost if the drive fails.
- `npm run restore` lists the backups and replaces everything in the app with the one you choose. Stop the app first. Your current data is backed up before anything changes. For backups kept elsewhere: `npm run restore -- "E:\Property backups"`.

Backups contain personal details and scrambled passwords, so keep them private. They don't include `server/.env`; on a new PC, run `npm run setup-env` again. Old backups are never deleted for you.

GitHub holds the code only, not your records.

## Where things are saved

- Details: MongoDB on this PC, database `property_management`. MongoDB accepts connections from this PC only.
- Photos and videos: `server/uploads/properties/`

## Problems

- **A phone can't open the address:** check that it's on the same Wi-Fi (not mobile data or a guest network), that `npm start` is running, and that you marked your Wi-Fi as private in `npm run firewall`. Some routers stop devices from seeing each other ("AP isolation" or "client isolation").
- **Port 5000 is already in use:** the app is already running in another window.
- **Could not connect to MongoDB:** open Services in Windows and start "MongoDB Server".
- **Forgot the only admin password:** run `npm run create-admin` with a different username and email, log in, and set a new password on the Manage Users page.
- **Blank page while developing:** stop `npm run dev` and start it again.

Use the app only on Wi-Fi you trust, and never forward port 5000 on your router. Traffic on the network is not encrypted.

## Development

- `npm run dev` runs the backend (port 5000) and the website with live changes at `http://localhost:5173`.
- `npm test` runs the API tests on their own temporary databases. `npm run lint` checks the code.
- `npm run try-backend` adds one property from the terminal.
