# Property Management App: Design Brief

Every page, what it contains, who can open it, and where it leads. The finished designs are in `design/` (open `design/index.html`), and the website matches them. The build order and API are in [plan.md](plan.md).

## 1. Direction

A calm, practical records tool. Property photos supply most of the colour, and the working pages stay quiet around them. People mostly look things up, so search, status and address must be quick to scan.

The look is flat and warm: cream pages, beige panels, black buttons, yellow and purple accents, square corners, thin lines and large, tight headings. The character sits in a few places only: the dashboard cards, the login page and the moving lines.

## 2. Foundations

The exact values are the tokens at the top of `client/src/index.css`. `design/foundations.html` shows them all.

### Colours

- Background: light `#FEF9EC`, dark `#1C1B19`
- Surface (panels, cards): light `#EFE8D3`, dark `#292724`
- Fields and labels: light `#FFFDF6`, dark `#1C1B19`
- Border: light `#E2DAC2`, dark `#3D3A35`
- Text: light `#242424`, dark `#F6F0E0`
- Muted text: light `#625E55`, dark `#B5AE9E`
- Main buttons: light `#242424`, dark `#F6F0E0`
- Links and icons: light `#6B47A6`, dark `#C3A9EE`
- Yellow `#FFBE18` and purple `#7E5CB7` fills, the same in both
- Danger: light `#B3261E`, dark `#F2A19B`

Yellow is only a background or decoration, never text on a light page: it is too faint to read.

Status colours are dots on a small label, always next to the status name:
- Available: light `#2A7D4F`, dark `#6CC793`
- Occupied: light `#7E5CB7`, dark `#B598E8`
- Sold: light `#242424`, dark `#B5AE9E`
- Under Maintenance: light `#D98A00`, dark `#FFBE18`

Warm theme, an extra choice in Settings next to Light, Dark and Match device. It has the same shapes and layout in its own four colours:
- Headings, buttons and links `#452829`, body and muted text `#57595B`
- Background `#F3E8DF`, cards and sections `#E8D1C5`
- The moving lines are brown, and the status dots are a little darker

### Type, spacing and shape

- Font: Inter Tight, bundled with the app for offline use
- Dashboard heading 46/46, page title 36/40, section title 22/28, card title 16/22, all medium weight and tightly spaced; body 15/22, small 13/20
- Tabular figures for counts and property IDs
- Spacing: 4, 8, 12, 16, 24, 32, 48
- Square corners, and no shadows. Things that float (menus, toasts) have a thin dark outline
- Touch targets at least 44 px on mobile, and a visible focus ring on every control

### Drawings and moving lines

- The house, skyline, globe and login drawings are made by `design/make-art.mjs` and take their colours from the theme.
- Winding lines drift behind the top bar, the empty part of the menu and the login page. They bend away from the pointer, never block a click, never cross the login form, and stay still for people who turn animations off. On phones there is no room for them.

### Artboard sizes

- Desktop 1440 wide: full sidebar (240), 3-column property grid
- Tablet 768 wide: icon sidebar (72), 2-column grid
- Mobile 390 wide: top bar with a menu drawer, 1-column grid

## 3. Page and route map

**Public**
- Login: `/login`
- Not Found: `*`

**Any signed-in user**
- Dashboard: `/`
- All Properties: `/properties`
- Property Detail: `/properties/:id`
- Property Owners: `/owners`
- Owner Detail: `/owners/:id`
- Settings: `/settings`

**Admin only**
- Add Property: `/properties/new`
- Edit Property: `/properties/:id/edit`
- Manage Users: `/users`

Route rules
- Signed out and opening a protected page: go to `/login`, then return to that page after login.
- Signed in and opening `/login`: go to `/`.
- Regular user opening an admin page: show "You don't have access to this page" with a link to `/`.
- Property `:id` is the property ID, such as `PROP-0001`.

## 4. App shell (all signed-in pages)

- **Sidebar:** app name, Dashboard `/`, All Properties `/properties`, Property Owners `/owners`, Add Property `/properties/new` (admin), Manage Users `/users` (admin), Settings `/settings`, Logout
- **Add property box:** for admins, at the bottom of the sidebar on large screens, in place of the Add Property link
- **Top bar:** light/dark switch, username and role. On the Dashboard it also has property search (a magnifier icon on phones), which opens `/properties?q=...`.
- Logout ends the session and opens `/login`. It is an action, not a page.
- Regular users don't see admin items at all; they are not shown disabled.

## 5. Pages

### 5.1 Login: `/login`

- **Contains:** app name, heading, skyline drawing, username or email, password with show/hide, Log in button, and the note "Need an account? Ask your administrator."
- **Goes to:** `/`, or the page first requested
- **States:** signing in, wrong details, too many attempts, server unreachable
- **API:** `POST /api/auth/login`

### 5.2 Dashboard: `/`

- **Contains:**
  - Welcome panel: greeting with the username, total properties, and three picture cards (available, occupied, owners)
  - Properties by location: horizontal bars, highest first
  - Properties by status: one divided bar, with the four statuses, any custom ones, and their counts. Custom statuses share one grey part of the bar
  - Recently added: the latest 6, without photos, in a list that scrolls
  - On large screens the lower half stretches to the bottom of the window, and the list is as tall as the charts
  - Add Property button (admin), where the sidebar has no box
- **Goes to:**
  - View all properties and See all: `/properties`
  - Owners: `/owners`
  - Available: `/properties?status=Available`
  - Occupied: `/properties?status=Occupied`
  - A location: `/properties?city=...`
  - A status: `/properties?status=...`
  - A recent property: `/properties/:id`
- **States:** loading placeholders, no properties yet (admins get an Add Property button), failed to load with Retry
- **API:** `GET /api/dashboard`

### 5.3 All Properties: `/properties`

- **Contains:**
  - Search by name, ID, place, address, type, status, description, owner or price. Every word must match something.
  - Filters: city, area, owner, type, status, min and max price. Price boxes apply on leaving them or pressing Enter.
  - Active filters as removable chips, and Clear filters
  - Sort: date added, name, location, price, each in both directions. Properties without a price come last.
  - Result count, card/table switch, pagination
  - Add Property (admin)
- **Card:** main image, name, ID, location, owner, price (or "Price not set"), type, status
- **Table:** small image, name and ID, location, owner, type, status, price, date added, actions (admin)
- **Goes to:** card or row `/properties/:id`; Add `/properties/new`; Edit `/properties/:id/edit`; Delete opens the confirmation
- **Mobile:** cards only, with filters in a bottom sheet
- **States:** loading, no properties yet, no matches with Clear filters, failed to load, property without a photo
- **API:** `GET /api/properties`, `GET /api/properties/filters`

### 5.4 Property Detail: `/properties/:id`

- **Contains:**
  - Back link, name, price, ID, status, type
  - Gallery: large image with thumbnails
  - Videos: player with seeking
  - City, area and complete address
  - Description
  - Specifications: size, bedrooms, bathrooms, floors, parking, year built, extra details. Empty ones are hidden.
  - Owner: name, phone, email, View owner
  - Date added and last updated
  - Edit and Delete (admin)
- **Goes to:** back to `/properties` with filters kept; owner `/owners/:id`; Edit `/properties/:id/edit`; an image opens the media viewer; after deletion `/properties`
- **States:** loading, no photos, no videos, video can't play, property not found
- **API:** `GET /api/properties/:id`, `GET /api/properties/:id/media/:mediaId`, `DELETE /api/properties/:id`

### 5.5 Add Property: `/properties/new` (admin)

One page with clear sections:
1. **Basics:** name, type, status, price, description. Price is optional, in rupees; "45 L", "1.2 cr" and "1 cr 20 L" are accepted and written out with Indian commas. A note says the ID is created on saving. Status lists the four statuses, custom ones in use, then Custom, which works like the one for type. Type lists House, Apartment, Land, Commercial, custom types already in use, then Custom, which opens a box for a new one (up to 40 characters).
2. **Location:** city, area, complete address
3. **Owner:** searchable list, plus Add new owner, which opens the owner form without losing entered data
4. **Specifications:** size and unit, bedrooms, bathrooms, floors, parking, year built, custom label/value rows. Land hides bedrooms, bathrooms and floors.
5. **Photos and videos:** drop area and file picker, previews, choose main image, remove, progress per file. Limits are visible: images 10 MB, videos 500 MB.

- **Required:** name, type, status, city, address, owner
- **Actions:** Save property, Cancel. These stay visible at the bottom on mobile.
- **Goes to:** saved `/properties/:id`; Cancel `/properties`
- **States:** field errors, saving, uploading, file rejected with the reason, property saved but some files failed (with Retry), leaving with unsaved changes
- **API:** `POST /api/properties`, `POST /api/properties/:id/media`, `PUT /api/properties/:id/cover`

### 5.6 Edit Property: `/properties/:id/edit` (admin)

- **Contains:** the Add Property form with current values, the ID as read-only text, and existing media with Replace, Remove and Set as main image
- **Actions:** Save changes, Cancel, Delete property
- **Goes to:** saved or cancelled `/properties/:id`; deleted `/properties`
- **States:** those of Add Property, plus loading and property not found
- **API:** `GET`, `PUT` and `DELETE /api/properties/:id`, plus the media routes

### 5.7 Property Owners: `/owners`

- **Contains:** search by name, phone or email; table with name, phone, email and number of properties; pagination; Add owner, Edit and Delete (admin)
- **Goes to:** row `/owners/:id`; Add and Edit open the owner form
- **Mobile:** stacked rows with tap-to-call phone numbers
- **States:** loading, no owners yet, no matches, failed to load
- **API:** `GET`, `POST /api/owners`; `PUT`, `DELETE /api/owners/:id`

### 5.8 Owner Detail: `/owners/:id`

- **Contains:** name, phone, email, address, notes, this owner's property cards, Edit and Delete (admin)
- **Goes to:** property card `/properties/:id`; back or deleted `/owners`
- **States:** loading, no properties, owner not found, and can't delete because the owner still has properties
- **API:** `GET`, `PUT`, `DELETE /api/owners/:id`; `GET /api/properties?owner=:id`

### 5.9 Manage Users: `/users` (admin)

- **Contains:** table with username, email, role, active or inactive, date created; Add user; Edit; Deactivate; Delete
- **Goes to:** Add and Edit open the user form
- **States:** loading, failed to load, username or email already used, last active admin can't be removed
- **API:** `GET`, `POST /api/users`; `PUT`, `DELETE /api/users/:id`

### 5.10 Settings: `/settings`

- **Contains:** username, email and role (read-only); appearance (light, dark, warm, match device); change password with current, new and confirm
- **States:** wrong current password, passwords don't match, password changed
- **API:** `GET /api/auth/me`, `PUT /api/auth/password`

### 5.11 Not Found and No Access

- **Contains:** what happened in one sentence, and a Go to Dashboard button
- **Goes to:** `/`, or `/login` when signed out

## 6. Overlays

- **Delete confirmation:** names the item and says what will be lost, such as "Delete Lake View House? This also deletes its 8 photos and 2 videos." Buttons: Cancel, Delete property.
- **Owner form:** name (required), phone (required), email, address, notes
- **User form:** username, email, role, password. When editing, the password field is an optional reset.
- **Media viewer:** full-screen image, previous/next, position such as "3 of 8", close, arrow keys and swipe
- **Mobile filter sheet:** all filters, Clear filters, Show results
- **Unsaved changes:** Keep editing, Discard changes
- **Toasts:** success and error messages

On mobile, forms open full screen.

## 7. Shared components

- Button: primary, secondary, quiet, danger; normal, hover, focus, disabled, loading
- Text input, text area, select, searchable select, password input; normal, focus, error, disabled
- Select opens the app's own menu, never the browser's: theme colours, square corners, a tick on the current choice, opening upwards when there is no room below
- Status badge (4 statuses, plus a grey dot for custom ones), filter chip, pagination, card/table switch
- Property card: with photo, without photo, loading
- Table row, picture card, location bar, upload tile (uploading, done, failed)
- Empty state, error state, dialog, toast

## 8. Order to design in Paper

1. Colours, type and shared components
2. App shell at all three sizes
3. All Properties, which sets the cards, filters and table
4. Property Detail
5. Add Property, then Edit
6. Dashboard
7. Owners, Owner Detail, Manage Users
8. Login, Settings, Not Found and No Access
9. Overlays and remaining states
10. Dark mode for each page

Name artboards `Page / Size / Theme`, for example `All Properties / Desktop / Light`. Pages with admin controls also need a regular-user version, named `All Properties / Desktop / Light / User`.

Use realistic sample content, including a very long address, a property with no photo, and an owner with no email.

## 9. Done when

- [ ] Every route in section 3 has desktop and mobile artboards
- [ ] Tablet is designed for the shell, All Properties, Property Detail and Add Property
- [ ] Every page has light and dark versions
- [ ] Every overlay in section 6 is designed
- [ ] Loading, empty and error states are covered
- [ ] Regular-user versions show no admin controls
