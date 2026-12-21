# Meeo Web (`meeo-web`)

Modern e-commerce storefront for **Meeo** — curated lifestyle goods, apparel, footwear, electronics, and home essentials built with Next.js App Router, React 19, TypeScript, and Tailwind CSS v4.

---

## Tech Stack

- **Framework:** Next.js 16 (`App Router`, Turbopack, React Compiler)
- **Language:** TypeScript 5 & React 19
- **Styling & UI:** Tailwind CSS v4, Material UI (`@mui/material`), Lucide Icons
- **State & Data Fetching:** Zustand, TanStack React Query, Axios
- **Auth:** Cookie/token-based authentication with silent refresh & Google OAuth (`@react-oauth/google`)

---

## Key Features

- **Home & Editorial Storefront (`/`)**: Hero showcase, service benefits, category highlights, trending products grid, and promotional banners.
- **Wide Instant Search**: Live suggestions for products, brands, and categories with instant prefetched navigation.
- **Catalog & Filtering (`/category`)**: Filter by category, brand, price bracket, deals, and stock availability, plus sort and search support.
- **Product Details (`/product/[id]`)**: Gallery viewer, variant/color selection, pricing, specifications, reviews, and recommendations with streaming loading skeletons.
- **Cart & Multi-Step Checkout (`/cart`, `/checkout`)**: Slide-out cart drawer, coupon codes, delivery address management, order review, and payment integration.
- **Wishlist, Account & Order Tracking (`/wishlist`, `/account`, `/orders`, `/track`)**: Saved items, profile/address management, order history, and shipment tracking.
- **Contextual Navigation**: Full navigation header on the Home page and compact page-specific headers on all inner routes.

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` or `.env.local` file in the project root. By default, API requests proxy `/api/v1/*` to `http://localhost:5000/api/v1` (configured in `next.config.ts`):

```env
BACKEND_INTERNAL_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_BACKEND_INTERNAL_URL=http://localhost:5000/api/v1
```

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
| `npm run test` | Run route, service, and query-key validation tests (`npm run test:routes`) |

---

## Project Structure

```text
src/
├── app/          # Next.js App Router pages, layouts, and loading states
├── components/   # Reusable UI, navigation headers, and storefront sections
├── config/       # API client (Axios with silent refresh) and SEO config
├── context/      # React Context providers (Auth, Cart, Wishlist, Theme, Toast)
├── data/         # Product and catalog data types/models
├── features/     # Feature-specific modules (auth, account, orders)
├── hooks/        # Custom React Query and UI hooks
├── lib/          # Utilities (socket, helpers, CSRF, device info)
├── routes/       # Centralized AppRoute and ApiRoute definitions
├── services/     # Backend API service modules and adapters
├── store/        # Zustand stores
└── types/        # TypeScript interfaces and API response types
```
