# Property Management App: Build Plan

A MERN app that runs on one Windows PC and is used by other devices on the same Wi-Fi. No cloud services, and no internet needed in normal use. Page designs are specified in [Design.md](Design.md).

## Fixed decisions

- The project lives outside OneDrive, so uploads never sync to the cloud.
- Two roles: `admin` (full control) and `user` (read-only). No public sign-up.
- Regular users see all property statuses, plus owners in read-only form.
- Statuses: Available, Occupied, Sold, Under Maintenance, or a custom status of up to 40 characters.
- Types: House, Apartment, Land, Commercial, or a custom type of up to 40 characters.
- Images: JPG, PNG, WebP, up to 10 MB each. Videos: MP4, WebM, up to 500 MB each.
- Property IDs are generated (`PROP-0001`), never change, and are never reused. They are used in URLs and folder names.

## Folder structure

```
property-management/
├── client/                  React + Vite + Tailwind
│   └── src/
│       ├── api/             the only code that calls the API
│       ├── components/      shared UI
│       ├── context/         auth, theme, toasts
│       ├── layouts/         app shell, login layout
│       ├── pages/           one file per route
│       └── routes/          route table and guards
├── server/                  Express + Mongoose
│   ├── config/  controllers/  middleware/  models/  routes/
│   ├── scripts/             create the first admin
│   ├── tests/
│   └── uploads/properties/PROP-0001/{images,videos}/
├── scripts/                 firewall, backup, restore
├── plan.md
├── Design.md
└── README.md
```

## Data models

**User**: `username` (unique), `email` (unique), `password` (bcrypt hash, never returned), `role`, `isActive`, `tokenVersion` (increasing it signs the user out everywhere), timestamps.

**Owner**: `ownerName`, `phone`, `email`, `address`, `notes`, timestamps.

**Property**
- `propertyId` (unique), `propertyName`, `owner` (reference to Owner), `propertyType`, `status`
- `location`: `{ city, area }`, and `address`: the complete address as text
- `description`
- `price`: rupees, optional
- `specifications`: `{ size, sizeUnit, bedrooms, bathrooms, floors, parking, yearBuilt, extra: [{ label, value }] }`
- `media[]`: `{ kind, filename, originalName, relativePath, mimeType, size, uploadedAt }`
- `coverMediaId`, timestamps

**Counter**: supplies the next property number.

Property indexes: `propertyId`, `owner`, `status`, `propertyType`, `location.city` + `location.area`, `propertyName`, `createdAt`.

Owner details exist only on Owner. Properties hold a reference, so a changed phone number is updated in one place.

## API

All routes start with `/api`. Everything except login requires a signed-in user.

**Auth**
- `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- `PUT /auth/password`: change own password

**Dashboard**
- `GET /dashboard`: totals, counts by status and location, recent properties

**Properties**
- `GET /properties`: `q, city, area, owner, type, status, minPrice, maxPrice, sort, order, page, limit`. All filters combine. Each word of `q` must match the name, ID, place, address, type, status, description, owner or price. `sort=price` puts unpriced properties last.
- `GET /properties/filters`: cities, areas and owners for the dropdowns
- `GET /properties/:propertyId`
- `POST /properties`, `PUT /properties/:propertyId`, `DELETE /properties/:propertyId` (admin)

**Media**
- `GET /properties/:propertyId/media/:mediaId`: serves the file, with Range support
- `POST /properties/:propertyId/media`: upload several files (admin)
- `PUT /properties/:propertyId/media/:mediaId`: replace (admin)
- `DELETE /properties/:propertyId/media/:mediaId` (admin)
- `PUT /properties/:propertyId/cover`: choose the main image (admin)

**Owners**
- `GET /owners`, `GET /owners/:id`
- `POST /owners`, `PUT /owners/:id`, `DELETE /owners/:id` (admin)

**Users** (admin)
- `GET /users`, `POST /users`, `PUT /users/:id`, `DELETE /users/:id`

Rules
- An owner who still has properties can't be deleted (409).
- The last active admin can't be deleted, deactivated or demoted (409).
- Errors look like `{ message, fields? }`, where `fields` maps form fields to messages.

## Phases

### Phase 1: Documents
- [x] `plan.md`
- [x] `Design.md`

### Phase 2: Design in Paper
- [ ] Foundations and shared components
- [ ] App shell and all pages
- [ ] Overlays, plus loading, empty and error states
- [ ] Final review before coding

### Phase 3: Frontend with mock data
- [x] Folders, dependencies, configuration and `CLAUDE.md`
- [x] Vite, Tailwind and React Router, with theme tokens from the design
- [x] Fonts and icons bundled locally
- [x] Mock API with an admin and a regular user
- [x] App shell, login, route guards, light/dark mode
- [x] Properties list: search, filters, sorting and paging, all kept in the URL
- [x] Property detail: gallery and video player
- [x] Add/edit form with media upload
- [x] Dashboard, owners, users, settings
- [x] Check every page in both roles, both themes and three widths

### Phase 4: Backend
- [x] Express, environment config, MongoDB connection, error handling
- [x] Models, indexes, validation, first-admin script
- [x] Auth: bcrypt, JWT in an httpOnly SameSite cookie, login rate limit, CSRF protection
- [x] Role checks on every admin route
- [x] Property, owner, user and dashboard APIs
- [x] Uploads: generated filenames, file-content checks, size limits, cleanup after failures
- [x] Protected media with Range streaming
- [x] API tests

### Phase 5: Connect and run on the LAN
- [x] Replace the mock API with the real one
- [x] Express serves the built frontend and API on `0.0.0.0:5000` (the security policy must also allow the theme script in `index.html`)
- [x] Confirm MongoDB listens only on `127.0.0.1`
- [x] Firewall script: port 5000, private networks only
- [x] Database and media backup and restore scripts (no extra tools needed)
- [x] README: setup, finding the PC's IP address, backups, troubleshooting

### Demo data
- [x] `npm run demo`: made-up records in their own database and folder, on this PC only
- [x] `npm run zip`: the project without settings, records, photos or backups, with `Open-the-Demo.md` for the person who gets it

### Phase 6: Final checks
- [x] Permissions tested through the API, not only by hiding buttons
- [x] Combined filters, rejected uploads, video seeking, media cleanup after deletion
- [x] A backup restored successfully
- [ ] Opened from a phone on the same Wi-Fi, with the internet disconnected

## Known limits

- LAN traffic is plain HTTP, so use the app only on Wi-Fi you trust. Never forward its port on the router.
- The PC must be on and awake for other devices to connect.
- The PC's local IP can change. Reserving it in the router keeps the address stable.
- Backups on the same drive don't protect against drive failure. Keep a copy on an external drive.
