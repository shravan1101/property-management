---
paths:
  - "client/**"
---

# Frontend

- One file per route in `src/pages/`; the route table and guards are in `src/routes/`.
- All data goes through `src/api/`. It is the only code that calls the server.
- Use the colour, spacing and breakpoint tokens in `src/index.css` rather than repeating hex values. They came from `design/styles.css`, which doesn't have the Warm theme.
- Light, dark and warm, and desktop, tablet and mobile widths, all have to work.
- Bundle fonts (`@fontsource-variable/hanken-grotesk`) and icons (`lucide-react`). Nothing loads from the internet.
- Search, filters, sorting and paging live in the URL and run on the server.
