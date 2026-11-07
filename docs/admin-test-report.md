# Admin verification — 26 October 2026

## Results

- Admin ESLint: passed, no warnings.
- Next.js route generation and TypeScript: passed.
- HTTP rendering: 39 routes and support-tab URLs returned 200.
- Internal navigation: 51 links checked; no broken links found. Static admin links in component source also matched existing routes.
- Static assets: 40 images and stylesheets returned 200.
- Automated checks: 370 passed, 0 failed. These include malformed browser-storage recovery in 29 parsers, price precision, invalid campaign dates, reserved-stock protection, variant limits, order and return filtering, upload restrictions, password validation, complaint evidence requirements and agreement PDF responses.

## Limits and outstanding checks

- Production build could not complete because this environment could not connect to Google Fonts to download Inter, DM Serif Display, Nothing You Could Do and Bodoni Moda. No production-build success is claimed.
- No browser was available through the browser connection. Visual desktop/mobile layout, hydration, clicks, keyboard navigation and real browser-storage/upload persistence were not verified end to end.
- Many account, publishing, payment, shipping and support actions are local demonstrations or drafts. Backend integration was not tested.
- The passing checks do not establish that every possible user flow is free of errors.

## Repeat

Start the development server, then run:

```sh
node scripts/check-admin.mjs
node node_modules/eslint/bin/eslint.js app/admin scripts/check-admin.mjs --max-warnings 0
node node_modules/next/dist/bin/next typegen
node node_modules/typescript/bin/tsc --noEmit --incremental false
```

The test script accepts a different base URL as its first argument and does not change live accounts or submit requests.
