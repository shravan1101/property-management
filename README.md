# Property Management

Local network property records app. See `plan.md` for the build plan and `CLAUDE.md` for working rules.

## Set up

1. Install Node.js 22.22 or newer and MongoDB.
2. In this folder, run `npm install`.
3. Run `npm run setup-env`. It creates `server/.env` with a new secret.
4. Run `npm run create-admin` and choose your username and password.


## Try the frontend

The website still runs on sample data; it is not connected to the backend yet.

1. Run `npm run dev -w client`.
2. Open `http://localhost:5173`.
3. Log in with `morgan` / `demo-pass-admin` (admin) or `casey` / `demo-pass-user` (regular user).

These accounts exist only in the sample data. Changes are lost when you refresh the page.

## Try the backend

The backend has login, properties, owners, users, the dashboard and photo/video uploads. Start it with `npm run dev -w server`, then in a second PowerShell window:

```powershell
$c = Get-Credential   # the admin you created
$body = @{ login = $c.UserName; password = $c.GetNetworkCredential().Password } | ConvertTo-Json
(Invoke-RestMethod -Method Post http://127.0.0.1:5000/api/auth/login -ContentType 'application/json' -Body $body -SessionVariable s).user
Invoke-RestMethod http://127.0.0.1:5000/api/auth/me -WebSession $s
```

Run the API tests with `npm test`. They use their own database, not your records.
