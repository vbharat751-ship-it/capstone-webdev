# RE:DRIP

RE:DRIP is a MERN capstone storefront for curated pre-owned fashion. The React storefront and administrator workspace share an Express API backed by MongoDB. The checkout accepts demonstration payments only.

**Live deployment** · [Storefront](https://redrip-capstone.vercel.app) · [Render API health](https://redrip-api.onrender.com/health) · [GitHub](https://github.com/vbharat751-ship-it/capstone-webdev)

The hosted catalogue has eight seeded products. Live customer sessions, address, cart and wishlist persistence, failed and paid simulated checkout, stock changes, admin fulfillment through Delivered, and order history passed. [Verification results](TESTING.md)

## Run locally

Use Node.js 22 or newer and npm. Configure a MongoDB Atlas database or a local MongoDB replica set. Checkout uses transactions, so a standalone MongoDB server cannot run the order workflow.

```sh
npm ci
npm --prefix backend ci
cp backend/.env.example backend/.env
```

In `backend/.env`, set `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `FRONTEND_URL` to the exact browser origin. To run the development seed, choose private passwords and fill in `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_CUSTOMER_EMAIL`, and `DEMO_CUSTOMER_PASSWORD`. Omit both entries in an account pair to skip that account. The seed can be rerun without resetting existing credentials or stock. Run the seed before the first demo.

```sh
npm --prefix backend run seed:demo
npm --prefix backend run dev
```

In a second terminal, run `npm run dev` and open `http://localhost:5173`. Vite proxies `/api` to port 5000 by default. The storefront uses real API data in development and production. The passwords in your private local environment file are the seeded account credentials. The separate `seed:admin` command provisions the first administrator when explicitly run with private environment values.

## Data model

| Collection | Purpose |
| --- | --- |
| Users | Customer and administrator accounts, bcrypt hashes, and session version |
| Categories | Unique names and slugs |
| Products | Category, INR price, images, sizes, colours, stock, optional per-variant inventory, publication status |
| Addresses | Customer-owned delivery addresses |
| Carts | One per customer, with product and variant quantities |
| Wishlists | One per customer, with saved product references |
| Orders | Customer, reference, line-item and address snapshots, totals, payment and fulfillment state |

## API

The following paths are relative to `/api`. A signed HTTP-only cookie supports session restoration. A bearer session token is also accepted. Staff access and record ownership are checked by the API.

| Methods | Paths |
| --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` |
| GET, PATCH | `/users/me` |
| PATCH | `/auth/password` |
| GET | `/products`, `/products/:id` |
| GET, PUT | `/cart`, `/wishlist` |
| GET, POST | `/addresses` |
| PATCH, DELETE | `/addresses/:id` |
| POST | `/checkout/quote`, `/orders` |
| GET | `/orders`, `/orders/:id` |
| PATCH | `/orders/:id/cancel` |
| GET, POST | `/admin/products`, `/admin/categories` |
| PATCH, DELETE | `/admin/products/:id`, `/admin/categories/:id` |
| PATCH | `/admin/products/:id/inventory`, `/admin/orders/:id` |
| GET | `/admin/orders`, `/admin/orders/:id`, `/admin/overview` |

The catalogue supports `search`, `category`, `size`, `colour`, `maxPrice`, `available`, `sort`, and `limit`. Checkout requests a signed quote, checks current stock and prices again, and commits stock changes, a persisted order, and cart clearing in one transaction. Replay of a completed quote returns that order while the quote is valid. The API accepts `simulation: "failure"` for the test payment path. Fulfillment advances through Placed, Confirmed, Shipped, and Delivered, with cancellation where permitted.

## Verify

With the local seeded API running, run `cd backend && node --env-file=.env --test` from the repository root. The test creates disposable records and should only run against a development database. Run `npm run build` at the root to build the storefront. [Recorded verification](TESTING.md)

## Deploy

1. **Atlas** Create a database and scoped database user. Allow your Render service's outbound network access and save the URI only in Render.
2. **Render** Create a Blueprint from this repository using `render.yaml`. Set `MONGODB_URI` and `FRONTEND_URL` to the exact Vercel origin. The Blueprint generates a JWT secret and starts the server from `backend/`. Open `/health` to verify readiness. Provision the first administrator with `npm run seed:admin` in a trusted environment using the deployment database URI and private admin credentials.
3. **Vercel** Import this repository with the root as the project directory. Use the Vite build and `dist` output. Set `VITE_API_BASE_URL=/api` and set `API_UPSTREAM_URL` to the Render HTTPS origin without `/api`. The gateway keeps browser requests and session cookies on the frontend origin. Use `COOKIE_CROSS_SITE=false` on Render for this mode. Redeploy after environment changes and repeat the signed-in checkout flow.

Keep database credentials, JWT secrets, and seeded passwords out of GitHub and all frontend environment variables. Preview photography is sourced from Unsplash. [Submission material](docs/SUBMISSION-KIT.md)

To seed a hosted demonstration database, use a trusted machine with Atlas access. Put only the Atlas URI in `backend/.env.production.local` and the demo usernames and passwords in `backend/.env.demo.local`. Both files are ignored by Git. The production seed requires the database name in an Atlas SRV URI and explicit opt-in.

```sh
cd backend
NODE_ENV=production node --env-file=.env.production.local --env-file=.env.demo.local src/seed-demo.js --allow-production-demo
```
