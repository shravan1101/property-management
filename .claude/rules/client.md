---
paths:
  - "client/**"
---

# Frontend

- One file per route in `src/pages/`; the route table and guards are in `src/routes/`.
- All data goes through `src/api/`. It is mock data first and the real API later, so pages don't change.
- Take colours, spacing and breakpoints from `design/styles.css`. Put them in the Tailwind theme rather than repeating hex values.
- Light and dark, and desktop, tablet and mobile widths, all have to work.
- Bundle fonts (`@fontsource-variable/hanken-grotesk`) and icons (`lucide-react`). Nothing loads from the internet.
- Search, filters, sorting and paging live in the URL and run on the server.
