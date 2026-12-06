# Verification

## Frontend checks completed

- Production build with `npm run build` and whitespace validation with `git diff --check`.
- Browser smoke test covered the homepage, catalogue navigation, search narrowing to one product, disabled add-to-bag before size selection, and a size M tee appearing in the bag at ₹1,290.
- Guest checkout and guest admin URLs redirected to sign-in.
- Catalogue width checks at 1440, 1280, 1024, 768, 390 and 360 CSS pixels showed no horizontal page overflow. The mobile menu opened at 360 px.
- The browser smoke test identified a React DOM attribute warning for the hero image. The attribute was corrected for React 18.

## Pending with the student API and MongoDB

- Register, log in and out, restore a session, validate invalid credentials and reject incorrect roles on the server.
- Load, create, edit and delete products and categories. Update stock and verify that inventory changes reach product and cart screens.
- Verify authenticated cart and wishlist persistence, address creation and editing, and state after reload.
- Validate checkout quotes, failed and successful simulated payments, duplicate submission prevention, order confirmation, history, cancellation and tracking.
- Verify admin order details, fulfillment updates and report totals against stored records.
- Run keyboard and responsive checks of the authenticated customer and admin pages using live data.
