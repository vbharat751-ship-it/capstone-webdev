# RE:DRIP

RE:DRIP is a React and Vite storefront for curated pre-owned fashion. The repository contains the capstone frontend and an Axios adapter for the independently developed Express and MongoDB backend.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
```

With no API URL configured, the storefront uses labeled sample products and the guest bag and wishlist live in memory. Protected routes lead to sign-in. To connect the student API, copy `.env.example` to `.env.local`, set `VITE_API_BASE_URL` to its actual base URL, and restart Vite. The frontend environment variable is public and must contain only a URL. Keep MongoDB credentials and all server secrets in the backend environment.

## Frontend workflows

- Catalogue links, search and filters share URL state. Product pages support gallery images, variants and stock-aware quantities.
- Sign-in, registration and session restoration use the API. Customer and admin routes use the role returned by the API.
- Signed-in customers can use cart and wishlist synchronization, address management, account settings, server-priced checkout, simulated payment and order tracking.
- The admin workspace has product and category forms, inventory controls, order details and fulfillment updates, and API-based summaries.

## Integration contract

The paths below describe the frontend adapter’s proposed contract. Align [the adapter](src/services/api.js) and response mappings with the student server before running end-to-end checks. A backend and MongoDB connection were unavailable in this checkout.

| Area | Frontend adapter paths and expected data |
| --- | --- |
| Session | `/auth/login`, `/auth/register`, `/auth/logout`, `/users/me`, `/auth/password`. Return `user` with ID, name, email and role (`customer` or `admin`). Session restoration uses the server cookie, with optional in-memory bearer tokens. |
| Catalogue | `/products` and `/products/:id`. Lists return `items` or `products`. Products include ID, name, price in INR, image URLs, category, stock, sizes and optional colours and variant stock. |
| Cart and wishlist | `GET/PUT /cart` and `GET/PUT /wishlist`. Cart reads return `items` with product display data and quantity. Writes send product ID, size, colour and quantity. Wishlist writes send an array of product IDs under `items`. |
| Addresses | `/addresses` and `/addresses/:id`. Return `items` for lists and the saved address for edits. |
| Checkout | `POST /checkout/quote` takes items and address and returns a quote with ID and numeric total, plus shipping when applicable. `POST /orders` takes the quote ID, items, address and `paymentMethod: DEMO`. Order confirmation requires an order ID and a payment status of `paid` or `success`. |
| Orders | `/orders`, `/orders/:id` and `/orders/:id/cancel`. Return persisted order data, including payment state, items, delivery address and fulfillment status. |
| Admin | `/admin/overview`, `/admin/products`, `/admin/categories`, `/admin/products/:id/inventory` and `/admin/orders` including detail and update paths. Collections return `items`. |

Responses may use a top-level JSON object or a `data` envelope. Review authentication, credentialed CORS and session expiry with the server implementation. The server owns authentication, role enforcement, record ownership, stock validation, authoritative pricing, duplicate order prevention and MongoDB persistence.

## Build and deploy

```sh
npm run build
npm run preview
```

Import this repository in Vercel. Use the repository root, the Vite preset, `npm run build`, and `dist` as the output directory. The included `vercel.json` provides client-side routing for direct links. When the student API is deployed, set `VITE_API_BASE_URL` to its HTTPS base URL in Vercel and redeploy. The backend should allow the frontend origin and configure its session cookies for the deployment.

See [TESTING.md](TESTING.md) for observed results and the remaining integration checks. Preview photography is sourced from Unsplash.
