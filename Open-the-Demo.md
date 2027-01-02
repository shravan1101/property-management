# Open the demo

This is a property records app, filled with made-up properties, owners and accounts to try. It runs only on your own PC, and nothing you do in it reaches anyone else.

These steps are for Windows. You need the internet for steps 1 to 3 only.

## Set up (once)

1. **Install Node.js.** Download the LTS version from <https://nodejs.org> and keep the suggested choices. It must be version 22.22 or newer.
2. **Install MongoDB Community Server** from <https://www.mongodb.com/try/download/community>. Choose **Complete**, and leave "Install MongoDB as a Service" ticked. You don't need MongoDB Compass.
3. **Unzip this project** (right-click the zip, **Extract All**). Open the `property-management` folder that has `package.json` in it, click the address bar at the top of the window, type `cmd` and press Enter. In the black window, run:

   ```
   npm install
   ```

   It takes a few minutes. Messages about "funding" or "warnings" are fine.

## Open it

1. In the same window, run:

   ```
   npm run demo
   ```

   The first time, this also builds the website and adds the demo records.
2. When it says "Property Manager is running", open <http://127.0.0.1:5001> in your browser.
3. Log in with one of these accounts. The password for all of them is `demo-pass-123`.
   - `demo-admin` can change everything.
   - `demo-user` can only look.
   - `demo-former` is deactivated, so its login is refused.

Keep the black window open while you use the app. Press **Ctrl+C** in it to stop.

Next time, open the folder the same way and run `npm run demo` again. Your changes are still there.

## Things to try

- **Search** for `house mapusa`, `villa` or `46 L`.
- **Filter** by price: type `50L` in Min price and `1.5 cr` in Max price.
- **Add a property** with a Custom type or status, and a photo.
- **Look at** "Sinquerim Fort Villa" for its photos, or "Lakeside Villa, Margao" for its video.
- **Change the theme** to Light, Dark or Warm in Settings.

## Start again

To undo your changes and put the demo records back as they were, press Ctrl+C and run:

```
npm run demo -- --reset
```

## If something goes wrong

- **"npm" is not recognised:** close the black window and open it again. If it still says so, install Node.js again.
- **Could not connect to MongoDB:** open **Services** in Windows, find "MongoDB Server" and start it.
- **The demo is already open:** it is running in another window. Use that one, or press Ctrl+C there first.
- **Running scripts is disabled:** you are in PowerShell. Use `cmd`, as in step 3.

To remove everything, delete the folder. The demo records are in a MongoDB database called `property_management_demo`.
