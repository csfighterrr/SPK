# GDSS — Product Pricing Strategy

A Group Decision Support System (GDSS) for determining product pricing strategies using **TOPSIS** and **Borda Count** methods.

**Stack:** Svelte · Node.js / Express · SQLite · Prisma ORM

---

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd SPK
```

### 2. Install dependencies & set up the database

```bash
# Install frontend dependencies
npm install

# Install backend dependencies and run database migration
cd backend
npm install
npx prisma migrate dev
npx prisma generate

cd ..
```

### 3. Run the application

From the **root folder**, start both frontend and backend concurrently:

```bash
npm run dev:all
```

| Service  | URL                   |
|----------|-----------------------|
| Frontend | http://localhost:5173 |
| Backend  | http://localhost:3001 |

---

## Additional Commands

```bash
# Open Prisma Studio — visual database browser (run inside /backend)
npx prisma studio
```
