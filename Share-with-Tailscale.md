# Share the app with a friend, using Tailscale

Tailscale connects your friend's device to your PC over a private, encrypted connection. The app stays on your PC. Nothing is uploaded, and the app is not put on the public internet.

- **Cost:** free for personal, non-commercial use.
- **Your PC** must be on, awake and running the app whenever your friend uses it.
- **Your friend** needs their own free Tailscale account and the Tailscale app.

**Think about this first:** a Regular user can't change anything, but can see every record, including owners' phone numbers, addresses and notes.

## Part 1: On your PC

### Step 1. Make an account for your friend

1. Open PowerShell in the project folder and run `npm start`. Keep the window open.
2. Open `http://localhost:5000` and log in as the admin.
3. Go to **Manage Users**, then **Add user**.
4. Fill in a username, an email and a password of at least 10 characters. Set the role to **Regular user**, and save.

Don't share your own admin login.

### Step 2. Install Tailscale

1. Download it from <https://tailscale.com/download/windows> and run the installer.
2. Find the Tailscale icon near the clock. It may be behind the small `^` arrow.
3. Right-click it, choose **Log in**, and sign in through the browser.

### Step 3. Let your friend open only this app

Do this before you share. Without it, your friend's device may be able to reach other things on your PC, such as shared folders.

1. Open <https://console.tailscale.com/admin> and go to **Access controls**.
2. Open the JSON editor and find the `"grants"` section. It may be called `"acls"` in an older account.
3. Replace that whole section with this:

   ```json
   "grants": [
     // Your own devices can reach each other.
     { "src": ["autogroup:member"], "dst": ["*"], "ip": ["*"] },
     // People you share with can open only the app.
     { "src": ["autogroup:shared"], "dst": ["*"], "ip": ["tcp:5000"] }
   ],
   ```

4. Save. Tailscale checks the text and tells you if something is wrong.

Make sure no other rule has `"src": ["*"]`, because that includes people you share with.

### Step 4. Share your PC

1. Open <https://console.tailscale.com/admin/machines>.
2. Find your PC in the list, open its `...` menu and choose **Share**.
3. Choose the **Copy invite link** tab. Leave **Reusable link** off, so the link works only once.
4. Select **Copy share link** and send it to your friend in a private message.

Treat the link like a password. If it isn't used, it stops working after 30 days.

### Step 5. Get the address

1. In the PowerShell window, press Ctrl+C, then run `npm start` again. It looks for addresses only when it starts.
2. Under "On other devices", find the address that starts with `100.` It looks like this:

   ```
   On other devices:  http://100.101.102.103:5000  (Tailscale)
   ```

3. Send your friend that address, their username and their password. Send the password separately, for example by phone.

## Part 2: What your friend does

You can copy this part and send it.

1. Install Tailscale from <https://tailscale.com/download>. It works on Windows, Mac, iPhone, iPad and Android.
2. Sign in with your own account. It's free.
3. Open the invite link I sent you and accept it.
4. Check that Tailscale is switched on.
5. In your browser, open the address I sent you. Include `http://` at the start and `:5000` at the end.
6. Log in with the username and password I gave you.

## Stop sharing

Do either of these. To be safe, do both.

- **In Tailscale:** open the Machines page, find your PC, choose **Share**, then the `...` menu next to your friend, then **Revoke invite**.
- **In the app:** open **Manage Users** and choose **Deactivate** next to your friend's name. This logs them out at once.

## If it doesn't work

**There's no address starting with `100.`**
Check that Tailscale is connected, then stop the app with Ctrl+C and run `npm start` again.

**The page doesn't open for your friend**

1. Check that your PC is awake, `npm start` is still running, and Tailscale is connected on both devices.
2. Ask your friend to look up your PC's address in their own Tailscale app. It's usually the same as yours, but can be different.
3. Check step 3: the port must be `tcp:5000`.
4. Windows Firewall may be blocking it. The app's normal rule allows only your own Wi-Fi. With Tailscale installed and connected, right-click Start, open **Terminal (Admin)**, and run this as one line:

   ```powershell
   New-NetFirewallRule -DisplayName "Property Management (Tailscale)" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 5000 -InterfaceAlias "Tailscale" -RemoteAddress 100.64.0.0/10
   ```

   It opens port 5000 to Tailscale devices only. To undo it later:

   ```powershell
   Remove-NetFirewallRule -DisplayName "Property Management (Tailscale)"
   ```

**It worked before, but stopped**

- Your PC may be asleep. Change this in Settings > System > Power.
- Tailscale asks each device to sign in again after 180 days by default. Right-click its icon and log in.

**Your friend can't accept the invite**
They must use their own Tailscale account, not one that belongs to a school or company.

## Keep it safe

- Don't turn on **Tailscale Funnel** for this app. It puts the app on the public internet.
- Don't open port 5000 on your router. Tailscale doesn't need it.
- Use a separate invite link and app account for each person.

## More help

- [Sharing a machine](https://tailscale.com/docs/features/sharing)
- [Installing on Windows](https://tailscale.com/docs/install/windows)
- [Access rules](https://tailscale.com/docs/features/access-control/grants)
