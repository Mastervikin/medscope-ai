# MedScope Assist

MedScope Assist is a Next.js + Prisma web app for hospital analysts to determine whether an action is allowed, needs physician approval, or is not allowed.

## Tech Stack
- Next.js (TypeScript, Pages Router)
- Node.js API Routes
- PostgreSQL
- Prisma ORM

## Quick Start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
3. Run Prisma migration and seed:
   ```bash
   npm run prisma:migrate -- --name init
   npm run prisma:seed
   ```
4. Start development server:
   ```bash
   npm run dev
   ```

## Default Seed Users
- Admin: `admin@medscope.local` / `Admin@123`
- Analyst: `analyst@medscope.local` / `Analyst@123`
- Reviewer: `reviewer@medscope.local` / `Reviewer@123`

## Performance Note
Decision logic is implemented as indexed rule lookups by role, action, context, country/state to support sub-second responses.

## HIPAA-Aligned Logging Approach
- Scenario logs intentionally avoid storing direct patient identifiers.
- Logs retain only role-driven decision context and system outputs.
