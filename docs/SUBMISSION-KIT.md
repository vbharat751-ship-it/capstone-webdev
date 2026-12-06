# RE:DRIP submission kit

## LinkedIn announcement draft

I’m sharing RE:DRIP, my B.Tech MERN capstone for buying curated pre-owned fashion. The project pairs an editorial React storefront with an Express API and MongoDB so customers can browse by size, colour or price, save pieces, and track their orders. The administrator workspace covers products, categories, stock, orders, and sales summaries.

The checkout uses a simulated payment. It gave me a way to demonstrate price confirmation, stock validation, and order tracking without collecting payment details. One design decision I can explain in the viva is why the API uses current prices and stock to verify a quote before creating an order.

The implementation used AI assistance. I’m preparing to demonstrate the code and explain the trade-offs.

[Project repository](https://github.com/vbharat751-ship-it/capstone-webdev)

## Two-minute demonstration script

Use the connected environment and disposable demo accounts. Hide passwords during sign-in and show the live outcome of each action.

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00–0:15 | Home page, then administrator sign-in | “RE:DRIP is a storefront for curated pre-owned fashion. I’ll show how a product moves through the catalogue, checkout, and fulfillment.” |
| 0:15–0:35 | Create an active product in an existing category and assign stock | “The administrator enters the INR price, size, colour, and stock. The API requires an administrator account for this operation.” |
| 0:35–1:00 | Customer sign-in, filtered catalogue, variant selection, bag | “The customer filters the catalogue, picks a variant, and adds it to the bag. Refreshing the account retrieves the saved cart from MongoDB.” |
| 1:00–1:25 | Delivery address, quote, simulated payment, confirmation | “The server checks the address, stock, and current price. The checkout uses a demonstration payment and records an order reference when the payment completes.” |
| 1:25–1:45 | Admin order detail and status update | “The administrator opens the stored order and advances its status. The order keeps the item price and address used at checkout.” |
| 1:45–2:00 | Customer order tracking and repository | “The customer opens the same order and sees the updated status. The repository includes setup instructions, the API contract, and the test record.” |

## Viva questions and answers

1. **How does React know which routes to show?** It reads the current user and role from the API. Express checks the role and, where relevant, ownership for each protected operation.
2. **Why use bcrypt with JWT?** bcrypt hashes passwords for storage. A signed JWT represents a session and is checked by the API on protected requests.
3. **Why use an HTTP-only cookie?** It lets the API identify the session on refresh without exposing the token to JavaScript. Browser cookie policy and CORS must allow credentialed requests in the deployed setup.
4. **What happens if a price or inventory count changes during checkout?** The backend supplies the initial quote and checks current product data again at purchase. An unavailable item or stale quote requires the customer to review checkout again.
5. **Why store item and delivery snapshots on orders?** The customer's historical receipt still reflects its original price, variation, and address after the catalogue or address book changes.
6. **How do quantities differ from inventory?** A cart line represents a customer's intended purchase. Product inventory represents stock on hand and is checked before order placement.
7. **How do you prevent customers from modifying another customer's order?** The customer route uses the authenticated account ID as part of its order lookup. Administrative changes run through a separate role check.
8. **How are closed orders represented?** Fulfillment uses Placed, Confirmed, Shipped, Delivered, and Cancelled. Payment status is tracked separately.
9. **Where do the database and authentication secrets go?** The backend process reads them from environment variables. React only receives the public API URL.
10. **What should a test of persistence demonstrate?** Read the cart, address, or order again after navigating away or signing back in. An API read after an independent request demonstrates the data was stored beyond component state.

## Final submission checklist

- [ ] Add your name, roll number, programme, guide, and institution as required by the handbook.
- [ ] Read the final report and apply the institution’s AI assistance disclosure format.
- [ ] Verify the final GitHub commit and repository visibility from the evaluator’s account.
- [x] Record the hosted [frontend](https://redrip-capstone.vercel.app), [API health endpoint](https://redrip-api.onrender.com/health), and [repository](https://github.com/vbharat751-ship-it/capstone-webdev).
- [x] Seed the hosted catalogue and administrator. Keep demo credentials in the private local environment file.
- [x] Confirm successful and failed checkout, role enforcement, persisted cart, wishlist, and orders, and admin fulfillment on the deployed API.
- [ ] Recheck mobile navigation on the deployed storefront before recording.
- [ ] Create disposable demo credentials. Share them through the university’s submission channel.
- [ ] Submit the DOCX, verify the evidence screenshots, and attach the demonstration recording if required.
- [ ] Review the announcement before posting.
