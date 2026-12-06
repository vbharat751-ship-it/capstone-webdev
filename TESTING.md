# RE:DRIP verification checklist

This checklist separates frontend preview behavior from work that depends on the student's independently implemented backend. Mark an item complete only after testing it in the relevant environment.

## Frontend preview checks

- [ ] Homepage, product catalogue, collection pages, about page, and not-found route render.
- [ ] Catalogue search, category and size filters, reset, and price sorting update the displayed preview records.
- [ ] Product detail variant selection validates before adding to bag.
- [ ] Cart quantity adjustment, removal, totals, empty state, and continue-shopping navigation work in the current session.
- [ ] Wishlist add/remove and move-to-bag work in the current session.
- [ ] Checkout fields enforce required values and six-digit Indian PIN format.
- [ ] Payment page states that this is a demonstration; submission does not claim payment or create an order without backend integration.
- [ ] Login/register forms validate required fields and show backend/network errors.
- [ ] Account/admin interfaces label data limitations and do not report fabricated orders or sales.
- [ ] Mobile navigation opens and closes; test at 1440, 1280, 1024, 768, 390 and 360 px.
- [ ] Keyboard focus is visible; controls have accessible labels; reduced-motion preference is respected.
- [ ] Broken links, missing images, console errors and horizontal overflow reviewed.

## Backend-dependent — pending until independently implemented

- [ ] Customer registration, duplicate email handling, login, logout, password hashing and session/JWT behavior.
- [ ] Server-enforced customer/admin authorization and unauthorized route/API access.
- [ ] Product/category CRUD, variants, inventory validation and persistence after refresh.
- [ ] Search/filter/sort against persisted catalogue data.
- [ ] Cart and wishlist persistence, stock limits and duplicate operations.
- [ ] Address create/edit/select and validation.
- [ ] Backend re-checks stock, price, shipping/tax and order totals at checkout.
- [ ] Simulated payment success/failure and persisted order creation/reference.
- [ ] Order history/details/status timeline and permitted cancellation.
- [ ] Admin order status updates and reports derived from actual records.
- [ ] API failure, malformed requests and authorization expiry behavior.

## Results

- Frontend build: passed with `npm run build` on 6 December 2026.
- Frontend browser checks: homepage render, catalogue navigation, product variant selection, add-to-bag, and cart total were manually observed in the local preview.
- Not checked manually: all remaining form flows, exact responsive viewport widths, full keyboard audit, and production console/network behavior.
- Backend tests: pending student implementation.
- Integration tests: pending API connection.
- Known limitation: sample catalogue image URLs are remote Unsplash URLs and require network access; replace with appropriately licensed optimized assets for production.
