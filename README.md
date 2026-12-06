# RE:DRIP

**Sustainable fashion and streetwear e-commerce platform** — a React/Vite frontend capstone. Brand line: *Pre-owned. Reimagined. Restyled.*

This repository currently contains the storefront frontend only. The university brief prohibits AI-generated backend work, so this project includes no Express server, MongoDB models, controllers, routes, middleware, authentication implementation, or payment/order business logic. Do not describe it as a connected full-stack application until your independently written backend is integrated and verified.

## What is implemented

- Editorial responsive storefront, collection pages, product detail, search, category/size filters, and price sorting.
- Registration and login forms that call a configurable API and display API failures; no hard-coded credentials or fake successful sign-in.
- Session-only preview cart and wishlist interactions, with quantity controls and totals.
- Checkout address form and explicit simulated-payment messaging. Order/payment submission is blocked until API integration.
- Account surfaces for orders, addresses, and settings.
- Admin overview, product/inventory, category, order and reports interfaces. Sample products are marked development preview; order and sales data are not fabricated.
- Central Axios adapter in `src/services/api.js`; all endpoints are integration examples and must be matched to the student's API contract.

## Technology

React 18, Vite, React Router, Axios, Lucide React, React Context, Sonner, React Hook Form dependency, Tailwind CSS configuration, and custom responsive CSS. The present UI uses custom CSS for the brand system.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` to the base URL of your own Express API. Do not commit `.env` or secrets. Without an API, account actions show errors, checkout cannot submit an order, and the admin interface uses clearly labelled local development fixtures.

## Build and deployment

```bash
npm run build
npm run preview
```

`vercel.json` configures SPA route fallback. Configure `VITE_API_BASE_URL` in Vercel project environment variables after independently deploying the backend. No live deployment is included in this repository.

## Frontend integration map

`src/services/api.js` is the replaceable adapter. It currently sketches calls for product listing/detail, auth login/register/logout/profile, cart, orders, and admin product/order operations. These are not a claim about an existing server. Implement and document the actual API contract yourself, including authorization, validation, stock/price revalidation, persistent cart/wishlist/address/order data, and order status updates. Treat backend totals as authoritative.

Preview catalogue records are in `src/data/products.js`; replace them with API results before presenting live inventory. Cart/wishlist state is held in React memory and is lost on refresh by design; it is not a database or a substitute for persistence.

## Suggested student-owned data/API documentation

The handbook references User, Address, Category, Product, Cart, Wishlist, and Order entities (Review optional). Add your actual schema relationships and endpoint list here after implementing them yourself. Do not copy endpoint names from this frontend adapter as proof that routes exist.

## Verification status

See [TESTING.md](TESTING.md) for the honest frontend/backend verification checklist. No GitHub, production URL, screenshots, demo credentials, DOCX report, LinkedIn post, or demonstration video is claimed here.
