# RE:DRIP verification

## Passed locally

- The HTTP integration test used a real MongoDB replica set. It exercised category and product management, variant inventory, catalogue filters, registration, login, logout, duplicate registration, invalid credentials, access control, invalid quantities, and out-of-stock handling.
- The same test exercised authenticated cart, wishlist, and address persistence across sessions, failed and successful simulated payments, duplicate order replay, fulfillment through Delivered, order ownership, and sales totals.
- A browser run verified registration, restoring the session after refresh, live catalogue search, product selection, a validated checkout total, successful demonstration payment, confirmation, and tracking of the stored order.
- The order history page had no horizontal overflow at a 390 px viewport.
- The Vercel gateway handler was checked locally with a stub upstream for path and query forwarding, body and session header forwarding, missing configuration, and invalid paths.
- `npm run build` and `git diff --check` passed.

## Hosted checks

- Render `/health` responded HTTP 200 with `{"status":"ready"}`. The Vercel catalogue route reached Render and returned HTTP 200 with an empty catalogue.
- Registration, login, and logout passed through the Vercel gateway. The cookie was Secure, HttpOnly, and SameSite=Lax. The old session was rejected after logout.
- A customer received HTTP 403 on the admin overview. The same account could read its cart and wishlist. A newly saved address survived logout and a fresh login.
- Pending on the hosted site: seeded catalogue, populated cart and wishlist, payment and order creation, admin fulfillment, and order persistence. The local workflow results above cover those paths separately.
