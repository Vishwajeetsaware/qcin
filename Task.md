You are an expert full-stack senior engineer and UI/UX designer. Build a complete, production-ready Manufacturing Quality Control + Customer Service SaaS platform.

STRICT RULES (follow exactly to save credits):
- Write clean, modular, production-grade code only. No unnecessary explanations, no long comments, no repeated code.
- Use the absolute minimum number of files and components needed.
- Prefer existing libraries and patterns over custom reinventing.
- Do not generate placeholder or incomplete code. Every feature must be functional.
- Respond with code + short file structure only. Keep responses concise.

TECH STACK (mandatory):
- Frontend: Next.js 15 (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion + Three.js / React Three Fiber for elegant 3D elements
- Backend & Auth & Realtime & Database: Supabase
- Hosting: Vercel
- Auth: Supabase Auth (email + magic link + Google optional)
- Real-time: Supabase Realtime
- Storage: Supabase Storage (for photos, documents, evidence)
- Charts: Recharts or ApexCharts
- Forms: React Hook Form + Zod
- State: Zustand (lightweight)
- Icons: Lucide React
- Dark/Light mode with elegant transitions

SUPABASE CREDENTIALS (use these):
- Project URL: https://pzwzbvfkltozkpuxbyab.supabase.co
- Publishable Key: sb_publishable_wnbwfJKJuCX7BqzxED9V2w_8jiaoQvH

VERCEL:
- Deploy ready for Vercel
- Owner email: vishwajeet17saware@gmail.com

PRODUCT NAME: QCIN – Quality Control Intelligence Network

CORE POSITIONING:
Modern multi-tenant SaaS Quality Management + Customer Service platform for any manufacturing company. Web + Mobile-ready (PWA first). Beautiful, fast, compliance-ready.

MULTI-TENANCY:
- Every company (tenant) is isolated
- Users belong to one or more plants/sites
- Role-based access: Super Admin, Company Admin, Quality Manager, Inspector, Operator, Customer Service, Viewer, Auditor

MUST-HAVE MODULES (implement all):

1. Executive & Quality Dashboard
   - Real-time KPIs: First Pass Yield, Scrap %, PPM, Cpk/Ppk, Cost of Poor Quality
   - SPC charts (X-bar, R, trend, Pareto)
   - Plant / Line / Shift filters
   - Beautiful animated cards and 3D-inspired data visualizations

2. Mobile-first Inspection & Data Capture
   - Configurable digital checklists
   - Barcode / QR scanning
   - Photo & video evidence upload
   - Offline support + sync
   - Digital signatures
   - Guided step-by-step inspection UI

3. Non-Conformance (NCR) + CAPA + 8D
   - Full workflow with root cause (5-Why, Fishbone)
   - Corrective & Preventive Actions
   - Effectiveness check
   - Linked to lots, inspections, customers

4. Full Traceability & Genealogy
   - Lot / Batch / Serial tracking
   - Forward & backward trace
   - Material + supplier lot linkage

5. Customer Service / Customer Quality Module (very important)
   - Customer Complaint logging (multi-channel)
   - Auto-link to production lot/serial
   - RMA / Returns management
   - Warranty claims tracking
   - Customer-facing portal (secure)
   - Customer-specific 8D
   - SLA & response time tracking
   - Customer scorecards

6. Supplier Quality
   - Incoming inspection
   - Supplier scorecards
   - CoA management

7. Document Control
   - Versioned SOPs & work instructions
   - Training acknowledgment

8. Calibration & Gauge Management
9. Audit Management
10. Training & Competency matrix
11. Advanced Reporting & PDF/Excel export
12. Notifications & Escalations (email + in-app)
13. Settings: Plants, Users, Roles, Custom fields, Workflows

UI / UX REQUIREMENTS (CRITICAL – make it extraordinary):
- Out-of-this-world, elegant, premium, client-attractive design
- Soft 3D depth, glassmorphism, subtle neumorphism where appropriate
- Smooth Framer Motion animations + micro-interactions
- High-end color palette (deep navy, elegant teal/emerald accents, clean whites, soft gradients)
- Beautiful typography (Inter + elegant display font)
- Floating 3D cards, subtle particle or geometric background elements (performance optimized)
- Mobile-first but desktop feels luxurious
- Dark mode is stunning
- Every screen must feel expensive and trustworthy (like Linear + Vercel + Stripe quality mixed with industrial elegance)
- Empty states, loading states, and micro-copy must be delightful

SEO (highest priority keywords):
Target and optimize for:
- manufacturing quality control software
- quality management system manufacturing
- SPC software
- CAPA software
- non conformance management
- manufacturing customer complaint software
- digital quality inspection app
- ISO 9001 quality software
- real-time quality dashboard manufacturing
- lot traceability software
- supplier quality management software

Implement:
- Proper metadata, Open Graph, Twitter cards
- Semantic HTML
- Fast Core Web Vitals
- Sitemap + robots.txt
- Structured data (SoftwareApplication)
- Clean URLs

DELIVERABLES ORDER (follow this sequence to save credits):
1. Project structure + package.json + Tailwind + shadcn setup
2. Supabase client + auth helpers + middleware
3. Database schema (SQL) – multi-tenant ready with RLS
4. Core layout + navigation + beautiful design system
5. Authentication pages (login, signup, magic link)
6. Dashboard (most impressive screen first)
7. Then one module at a time (start with Inspections → NCR/CAPA → Customer Service)

Start now by creating the complete project foundation (folder structure, configs, Supabase client, auth, beautiful root layout, and the main dashboard shell with 3D elegant design).

Make the first visual impact extremely strong so the client falls in love immediately.