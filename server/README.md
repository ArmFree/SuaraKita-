# SuaraKita! Backend (`server/`)

Backend API and PostgreSQL database layer for **SuaraKita!** (Kota Depok Public Complaint Platform).

## Prerequisites

- **Node.js** (v18+ recommended)
- **PostgreSQL** (v14+ / v16 recommended)

## Step-by-Step Setup

1. **Create the PostgreSQL database:**
   Open `psql` or pgAdmin and run:
   ```sql
   CREATE DATABASE suarakita_db;
   ```

2. **Create your `.env` file:**
   Copy `server/.env.example` to `server/.env` and fill in your PostgreSQL connection string (`DATABASE_URL`), a random `JWT_SECRET`, and development seed passwords.
   > Never commit `.env` to Git.

3. **Install dependencies** (if not already installed):
   ```bash
   cd server
   npm install
   ```

4. **Run database migrations:**
   Creates all 14 tables, foreign keys, constraints, and indexes from `migrations/001_init.sql`:
   ```bash
   npm run migrate
   ```

5. **Run development seed data:**
   Seeds Kota Depok's 11 Kecamatan & 63 Kelurahan, initial complaint categories, 3 development accounts (`admin`, `petugas`, `warga`), and inactive placeholder emergency contacts:
   ```bash
   npm run seed
   ```

6. **Start the development server:**
   ```bash
   npm run dev
   ```
   Test the health check endpoint at: `http://localhost:5000/api/v1/health`
