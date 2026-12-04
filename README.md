# SIDRA — Fine Jewellery E-Commerce Frontend

Frontend web application for the **SIDRA** luxury jewellery marketplace, built with **Next.js 16** (App Router), **React 19**, **TypeScript**, and **Tailwind CSS**.

---

## Tech Stack

- **Framework:** Next.js 16.3.6 (App Router, Turbopack, Standalone output)
- **UI & Styling:** React 19, Tailwind CSS v4
- **Language:** TypeScript
- **Containerization:** Docker (multi-stage `node:20-alpine` build)

---

## Getting Started (Local Development)

### 1. Prerequisites
- **Node.js** `20+`
- **npm** `10+`

### 2. Environment Variables
Create a `.env.local` file in the project root (if you need custom API endpoints):

```env
NEXT_PUBLIC_USER_API_URL=https://user-api.sidra.gold
NEXT_PUBLIC_SELLER_API_URL=https://seller-api.sidra.gold
NEXT_PUBLIC_API_URL=https://user-api.sidra.gold
```

### 3. Install & Run

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev
```

### 4. Production Build (Local)

```bash
npm run build
npm run start
```

---

## Run with Docker

The repository includes a multi-stage `Dockerfile` configured for Next.js `standalone` output.

### Build the image

```bash
docker build -t sidra-frontend .
```

If you need to override the backend API URLs at build time:

```bash
docker build \
  --build-arg NEXT_PUBLIC_USER_API_URL=https://user-api.sidra.gold \
  --build-arg NEXT_PUBLIC_SELLER_API_URL=https://seller-api.sidra.gold \
  --build-arg NEXT_PUBLIC_API_URL=https://user-api.sidra.gold \
  -t sidra-frontend .
```

### Run the container

```bash
docker run -p 3000:3000 sidra-frontend
```

The app will be available at [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```text
├── app/              # Next.js App Router pages & internal API proxy routes
├── components/       # UI components organized by domain (home, collections, brands, account, checkout, return, etc.)
├── context/          # React Context providers (Auth, Cart & Wishlist)
├── lib/api/          # Backend API clients & TypeScript DTOs
├── public/           # Static assets
├── Dockerfile        # Multi-stage production Docker build
├── .dockerignore     # Docker build context exclusions
└── next.config.ts    # Next.js configuration (standalone output & image domains)
```
