# 01 — Repository Audit

> **Phase 0 Deliverable** · Green & Young — Smart Interior Studio  
> **Scope:** Factual audit of the existing repository. No application code, schemas, dependencies, or configurations were modified.

---

## 1. Existing Implementation — Technology Stack

| Layer | Technology | Verified Version / Source |
|---|---|---|
| Framework | Next.js (App Router) | `16.2.6` (`package.json`) |
| UI Runtime | React & React DOM | `^19` (`package.json`) |
| Language | TypeScript | `5.7.3` (`tsconfig.json`, `strict: true`) |
| Package Manager | npm | `package-lock.json` present |
| Styling | Tailwind CSS v4 + `@tailwindcss/postcss` | `^4.2.0` (`app/globals.css`, `postcss.config.mjs`) |
| UI Primitives | `shadcn` (`base-nova`), `@base-ui/react`, `class-variance-authority`, `tw-animate-css` | `^4.8.0`, `^1.5.0` (`components.json`) |
| Icons | `lucide-react` | `^1.16.0` |
| Motion / Animation | `framer-motion`, `gsap` (`ScrollTrigger`) | `^12.40.0`, `^3.15.1` |
| Forms & Validation | `react-hook-form`, `@hookform/resolvers`, `zod` | `^7.78.0`, `^5.4.0`, `^4.4.3` |
| Data Tables | `@tanstack/react-table` | `^8.21.3` |
| Database | MongoDB (Native Node.js Driver — **No ORM / No SQL**) | `mongodb ^7.7.0` (`lib/mongodb.ts`) |
| Authentication | `better-auth` + `mongodbAdapter` | `^1.6.15` (`lib/auth.ts`, `lib/auth-client.ts`) |
| Image Storage | Cloudinary (`cloudinary` v2 SDK) | `^2.10.0` (`lib/cloudinary.ts`, `app/api/upload/route.ts`) |
| Transactional Email | Resend | `^6.12.4` (`lib/emails.ts`) |
| Analytics | `@vercel/analytics` + GTM (`GTM-5GJPZVZG`) + GA4 (`G-Q8MZP37MHY`) | `1.6.1` (`app/layout.tsx`, `lib/site-config.ts`) |
| Linting / Perf Audit | `eslint ^9.39.4`, `eslint-config-next ^16.2.9`, `lighthouse ^13.4.0` | `package.json` |
| Automated Testing | **None installed** (No Vitest, Jest, Playwright, or Cypress) | Verified in `package.json` |
| Deployment Target | **UNKNOWN** (Vercel Analytics present; no `vercel.json`, `Dockerfile`, or CI workflow inspected/present in root) | Root directory check |

---

## 2. Project Folder Structure (Verified)

```text
greenAndYoung/
├── app/
│   ├── layout.tsx                      # Root layout (Geist font, GTM, JSON-LD, SessionProvider)
│   ├── page.tsx                        # Homepage (ISR revalidate = 60)
│   ├── globals.css                     # Tailwind v4 @import + :root / .dark tokens
│   ├── about/page.tsx                  # Brand story page
│   ├── auth/page.tsx                   # Authentication page
│   ├── gallery/page.tsx & [id]/        # Interior gallery & detail routes
│   ├── market-intelligence/page.tsx & [id]/ # Editorial articles & detail routes
│   ├── admin/
│   │   ├── layout.tsx                  # Client-side Admin shell (sidebar + dark/light toggle)
│   │   ├── page.tsx                    # Admin dashboard overview
│   │   ├── actions/*.ts                # 11 Next.js Server Action modules
│   │   ├── appointments/ & bookings/   # Operations views
│   │   ├── catalog/{categories,packages,services}/
│   │   ├── marketing/{inquiries,newsletter}/
│   │   ├── people/staff/
│   │   └── studio/{before-after,gallery,hero,lookbook,promotions,settings}/
│   └── api/
│       ├── auth/[...better-auth]/route.ts
│       ├── appointments/ & [id]/
│       ├── bookings/ & [id]/
│       ├── categories/route.ts
│       ├── contact/route.ts
│       ├── estimate/route.ts
│       ├── newsletter/route.ts
│       ├── packages/route.ts
│       └── upload/route.ts
├── components/                         # 24 root UI sections + components/admin/
├── docs/                               # Existing project docs (untouched)
├── lib/                                # DB, auth, Cloudinary, Resend, Zod schemas, static data
├── public/                             # Static images (interiors, transformations, awards, logo)
├── scripts/                            # Maintenance/seed scripts (contents not executed)
├── proxy.ts                            # Next.js 16 Edge proxy (rate limiter + /admin cookie check)
├── next.config.js & next.config.mjs    # WARNING: Dual config files present
├── components.json                     # shadcn base-nova configuration
└── tsconfig.json                       # Strict TS with @/* path alias
```

---

## 3. Existing Configuration Findings & Anomalies

1. **Dual Next.js Config Files (`next.config.js` AND `next.config.mjs`)**:
   - Both exist in the repository root. Next.js prioritizes `next.config.js` over `next.config.mjs`, which means `next.config.mjs`'s `remotePatterns` (`res.cloudinary.com`, `images.unsplash.com`), `Cache-Control` headers, `compress`, and `allowedDevOrigins` may be shadowed by `next.config.js` (`domains: []`, `qualities: [75, 90, 95]`).
2. **`typescript.ignoreBuildErrors: true` in `next.config.mjs`**:
   - Masks type errors during production builds if `.mjs` is active.
3. **No `components/ui/` Directory Yet**:
   - `components.json` maps `@/components/ui`, and `shadcn` + `@base-ui/react` are installed, but no `components/ui` primitives folder currently exists under `components/`.
4. **Legacy Salon Artifacts in `lib/schemas.ts`**:
   - `categorySchema` and `packageSchema` still contain `gender: z.enum(['WOMEN', 'MEN', 'UNISEX'])`, `iconName: 'Scissors'`, `durationMinutes`, and `.uuid()` validators (incompatible with MongoDB 24-char hex `ObjectId`s).
5. **No Automated Test Infrastructure**:
   - `package.json` has only `dev`, `build`, `start`, and `lint` scripts; zero unit, integration, or E2E test runners are configured.

---

## 4. Risks & Dependencies

| Risk | Severity | Details |
|---|---|---|
| Dual `next.config.js` / `.mjs` | High | Can break Cloudinary image optimization and headers in production. Must be merged in Phase 1. |
| Native MongoDB (no ORM) | Medium | No built-in migration runner or relational foreign-key enforcement; requires explicit index bootstrap scripts and Zod runtime validation. |
| Missing Admin RBAC enforcement | Critical | Server actions (`app/admin/actions/*`), `app/api/upload`, and `app/admin/layout.tsx` do not enforce server-side session/role checks (detailed in `09-security-and-testing.md`). |
| Missing test runner | Medium | Pricing engine math must be unit-tested before production launch. |
