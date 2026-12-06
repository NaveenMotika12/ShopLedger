# Repository Guidelines

## Project Structure & Architecture

This repository is a Node.js/Express point-of-sale, inventory, Khata ledger, reporting, and GST invoicing app. `server.js` serves `public/` and mounts API routes. Endpoint handlers live in `routes/`; business logic lives in `lib/` (pricing, tax, coupons, inventory, orders, ledger, reports, dates, invoice, and JSON storage). `config.js` holds shop and application settings. Browser assets are in `public/index.html`, `public/js/`, and `public/css/`. `data/db.json` is the application’s persisted data. `docs/` contains project documentation and diagrams. No test directory is present.

## Build, Test & Development Commands

`package.json` defines these scripts:

- `npm start` — runs `node server.js`.
- `npm test` — placeholder that prints “Error: no test specified” and exits with an error; there is no configured test suite.

Dependencies are Express and body-parser. No build, lint, or formatting scripts are defined. Do not assume additional commands or tooling are available.

## Coding Style & Naming

Follow the existing CommonJS JavaScript style: `require()` imports, `exports`/`module.exports`, `var` declarations, and callback-style Express handlers. Use two-space indentation, semicolons, and single-quoted strings as in the surrounding files. Keep route handlers focused on request validation and responses; put reusable business logic in `lib/`. Use descriptive lower-case filenames such as `pricing.js` and `gst-reconciliation` route paths. No formatter or linter is configured.

## Testing & Change Checks

There is no working test command or test framework configured. Before changing behavior, inspect the route, its library dependencies, browser callers, and relevant configuration. For pricing or invoices, compare checkout calculations with invoice calculations. Review changes and preserve existing data shape and behavior where possible.

## Commits & Pull Requests

Git history is unavailable in this checkout, so repository-specific commit conventions cannot be confirmed. Use a short imperative commit subject and a focused change. In pull requests, describe behavior changes, list verification performed, and include UI screenshots when the browser interface changes.

## Data & Configuration Safety

Preserve `data/db.json` and its existing records; do not replace or reset it for unrelated work. Keep secrets and environment-specific values out of source changes. Check `config.js` before changing defaults that affect prices, tax, coupons, or inventory.
