# Property Management App: Design Brief

What to design in Paper: every page, what it contains, who can open it, and where it leads. The build order and API are in [plan.md](plan.md).

## 1. Direction

A calm, practical records tool. Property photos supply most of the colour, and the interface stays quiet around them. People mostly look things up, so search, status and address must be quick to scan.

## 2. Foundations

These are starting values. Change them in Paper if you like; the final Paper values become the Tailwind theme.

### Colours

- Background: light `#F5F7F7`, dark `#111617`
- Surface: light `#FFFFFF`, dark `#1A2122`
- Raised surface: light `#FFFFFF`, dark `#232C2D`
- Border: light `#D9E0E0`, dark `#344041`
- Text: light `#172022`, dark `#E7EDED`
- Muted text: light `#546164`, dark `#A1AFB1`
- Primary: light `#0F5E63`, dark `#6CC5CB`
- Text on primary: light `#FFFFFF`, dark `#0C1819`
- Danger: light `#B3261E`, dark `#F2A19B`

Status colours, always shown with the status name:
- Available: light `#1E6B3C`, dark `#7FD19B`
- Occupied: light `#1F55A5`, dark `#93BBF5`
- Sold: light `#5B4A8A`, dark `#BFB0EC`
- Under Maintenance: light `#855000`, dark `#EDBB6B`

Warm theme, an extra choice in Settings next to Light, Dark and Match device:
- Headings, buttons and links `#452829`, body and muted text `#57595B`
- Background `#F3E8DF`, cards and sections `#E8D1C5`
- Status and danger colours are slightly darker than in light, to stay readable on the cards

### Type, spacing and shape

- Font: Hanken Grotesk, bundled with the app for offline use
- Page title 28/36 semibold, section title 20/28 semibold, card title 16/24 semibold, body 15/24, small 13/20
- Tabular figures for counts and property IDs
- Spacing: 4, 8, 12, 16, 24, 32, 48
- Corners: 6 for inputs and buttons, 10 for cards and dialogs
- Shadows only on things that float: menus, dialogs, toasts
- Touch targets at least 44 px on mobile, and a visible focus ring on every control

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
- **Top bar:** property search, light/dark switch, username and role
- Search opens `/properties?q=...`
- Logout ends the session and opens `/login`. It is an action, not a page.
- Regular users don't see admin items at all; they are not shown disabled.

## 5. Pages

### 5.1 Login: `/login`

- **Contains:** app name, username or email, password with show/hide, Log in button, and the note "Need an account? Ask your administrator."
- **Goes to:** `/`, or the page first requested
- **States:** signing in, wrong details, too many attempts, server unreachable
- **API:** `POST /api/auth/login`

### 5.2 Dashboard: `/`

- **Contains:**
  - Counts: total properties, total owners, available, occupied
  - Properties by location: horizontal bars, highest first
  - Recently added: the latest 6 property cards
  - Add Property button (admin)
- **Goes to:**
  - Total properties: `/properties`
  - Owners: `/owners`
  - Available: `/properties?status=Available`
  - Occupied: `/properties?status=Occupied`
  - A location bar: `/properties?city=...`
  - A property card: `/properties/:id`
- **States:** loading placeholders, no properties yet (admins get an Add Property button), failed to load with Retry
- **API:** `GET /api/dashboard`

### 5.3 All Properties: `/properties`

- **Contains:**
  - Search by name, ID, address or owner
  - Filters: city, area, owner, type, status
  - Active filters as removable chips, and Clear filters
  - Sort: date added, name, location, each in both directions
  - Result count, card/table switch, pagination
  - Add Property (admin)
- **Card:** main image, name, ID, location, owner, type, status
- **Table:** small image, name and ID, location, owner, type, status, date added, actions (admin)
- **Goes to:** card or row `/properties/:id`; Add `/properties/new`; Edit `/properties/:id/edit`; Delete opens the confirmation
- **Mobile:** cards only, with filters in a bottom sheet
- **States:** loading, no properties yet, no matches with Clear filters, failed to load, property without a photo
- **API:** `GET /api/properties`, `GET /api/properties/filters`

### 5.4 Property Detail: `/properties/:id`

- **Contains:**
  - Back link, name, ID, status, type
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
1. **Basics:** name, type, status, description. A note says the ID is created on saving.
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
- Status badge (4 statuses), filter chip, pagination, card/table switch
- Property card: with photo, without photo, loading
- Table row, count tile, location bar, upload tile (uploading, done, failed)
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
