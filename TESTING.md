# RE:DRIP verification

## Passed locally

- The HTTP integration test used a real MongoDB replica set. It exercised category and product management, variant inventory, catalogue filters, registration, login, logout, duplicate registration, invalid credentials, access control, invalid quantities, and out-of-stock handling.
- The same test exercised authenticated cart, wishlist, and address persistence across sessions, failed and successful simulated payments, duplicate order replay, fulfillment through Delivered, order ownership, and sales totals.
- A browser run verified registration, restoring the session after refresh, live catalogue search, product selection, a validated checkout total, successful demonstration payment, confirmation, and tracking of the stored order.
- The order history page had no horizontal overflow at a 390 px viewport.
- The Vercel gateway handler was checked locally with a stub upstream for path and query forwarding, body and session header forwarding, missing configuration, and invalid paths.
- `npm run build` and `git diff --check` passed.

## Hosted checks pending

Atlas database configuration, Render health checks, Vercel gateway routing, and a full workflow over the deployed domains require account and environment setup.
