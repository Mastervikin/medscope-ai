#🦷 MedScope Assist

MedScope Assist is a full-stack web application that helps dental clinics generate legally structured, risk-aware consent documents while enforcing role-based compliance rules.

It combines:

* Clinical decision rules
* Procedure templates
* Medical history risk modifiers
* Professional PDF consent generation
* Role-based access control

Built as both a functional dental tool and a foundation for a larger medico-legal SaaS platform.

---

## 🚀 What It Does

### 1️⃣ Smart Consent Generation

* Select a dental procedure (Extraction, RCT, Implant, etc.)
* Add patient details
* Select medical history risk factors
* Automatically generate a structured, professional consent document
* Download printable PDF

### 2️⃣ Risk Intelligence Layer

Each consent form dynamically incorporates:

* Base procedural risks
* Patient-specific risk modifiers (e.g., diabetes, anticoagulants, pregnancy)
* Clinical prompts for safer documentation

### 3️⃣ Role-Based Compliance Engine

Built-in decision engine determines whether actions are:

* ✅ Allowed
* ⚠️ Requires Approval
* ❌ Not Allowed

Based on:

* User role (Admin / Analyst / Reviewer)
* Action type
* Patient context
* Country / State rules

---

## 🏗 Architecture

* **Frontend:** Next.js (TypeScript, Pages Router)
* **API Layer:** Node.js API Routes
* **Database:** PostgreSQL
* **ORM:** Prisma
* **Authentication:** Role-based login system
* **PDF Engine:** Dynamic server-side PDF rendering
* **Decision Engine:** Indexed rule lookup via Prisma

The schema is designed to scale toward:

* Multi-clinic deployment
* Country-specific compliance rules
* Insurance eligibility modules
* Audit logging & medico-legal workflows

---

## 🧠 Why This Project Exists

Clinical documentation and consent are often:

* Generic
* Poorly personalized
* Legally fragile
* Inconsistent across clinics

MedScope Assist aims to bring:

* Structured risk articulation
* Better documentation hygiene
* Role-based compliance enforcement
* Printable medico-legal clarity

---

## 📦 Features

* ✔ Procedure template management
* ✔ Medical history risk modeling
* ✔ Dynamic consent generation
* ✔ Professional PDF export
* ✔ Role-based decision rules
* ✔ Seeded demo roles & users
* ✔ Indexed performance lookups
* ✔ HIPAA-conscious logging approach

---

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
---

## Default Seed Users
- Admin: `admin@medscope.local` / `Admin@123`
- Analyst: `analyst@medscope.local` / `Analyst@123`
- Reviewer: `reviewer@medscope.local` / `Reviewer@123`

## 📈 Roadmap

* [ ] Electronic signature capture
* [ ] Insurance eligibility simulation module
* [ ] Multi-clinic (multi-tenant) architecture
* [ ] AI-generated personalized risk narratives
* [ ] Country-specific compliance rule packs
* [ ] Production deployment (Docker + cloud hosting)
* [ ] Audit trail dashboard

---

## 🎯 Vision

MedScope Assist is designed as the foundation for:

* AI-driven dental clinic automation
* Hospital compliance intelligence systems
* Medico-legal SaaS infrastructure
* Clinical risk documentation tooling

This project serves both as:

* A real functional application
* A scalable SaaS architecture prototype
* A portfolio demonstration of full-stack capability

## Performance Note
Decision logic is implemented as indexed rule lookups by role, action, context, country/state to support sub-second responses.
