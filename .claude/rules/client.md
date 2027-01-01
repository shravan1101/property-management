---
paths:
  - "client/**"
---

# Frontend

- One file per route in `src/pages/`; the route table and guards are in `src/routes/`.
- All data goes through `src/api/`. It is the only code that calls the server.
- Use the colour, spacing and breakpoint tokens in `src/index.css` rather than repeating hex values. They match `design/styles.css`, which has the same class names.
- Light, dark and warm, and desktop, tablet and mobile widths, all have to work.
- Bundle fonts (`@fontsource-variable/inter-tight`) and icons (`lucide-react`). Nothing loads from the internet.
- Search, filters, sorting and paging live in the URL and run on the server.
