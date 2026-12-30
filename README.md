<div align="center">

# Kamrul Islam — Editorial Portfolio & Full-Stack CMS

**A production full-stack creative studio portfolio and private Admin CMS unifying Commercial Video Post-Production, AI-Assisted Content Creation, Web Engineering, and IT Operations into one monochrome Next.js 16 + Hono + Supabase monorepo.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-141416?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-141416?style=flat-square&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-141416?style=flat-square&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Hono](https://img.shields.io/badge/Hono-4.13.28-141416?style=flat-square&logo=hono&logoColor=E36002)](https://hono.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-141416?style=flat-square&logo=supabase&logoColor=3ECF8E)](https://supabase.com/)
[![Hosted on Netlify](https://img.shields.io/badge/Hosted_on-Netlify-141416?style=flat-square&logo=netlify&logoColor=00C7B7)](https://kamrulislam.me)
[![pnpm audit](https://img.shields.io/badge/pnpm_audit-0_vulnerabilities-10B981?style=flat-square)](#performance--security-highlights)
[![Tests](https://img.shields.io/badge/Tests-44_Vitest_%2B_4_Playwright-10B981?style=flat-square)](#local-development-setup)

<br />

**[Live Portfolio](https://kamrulislam.me)** &nbsp;·&nbsp; **[Searchable Archive](https://kamrulislam.me/projects)** &nbsp;·&nbsp; **[Live Projects API](https://kamrulislam.me/api/projects)** &nbsp;·&nbsp; **[Live CV Viewer](https://kamrulislam.me/cv)** &nbsp;·&nbsp; **[Contact](https://kamrulislam.me/contact-us)**

</div>

<br />

<div align="center">
  <img src="./docs/preview.png" alt="Kamrul Islam Portfolio — Live Desktop Preview (1280×900)" width="100%" />
  <br />
  <sub><em>Live desktop capture of <a href="https://kamrulislam.me">kamrulislam.me</a> showing the Gambarino editorial hero, live Dhaka clock, <code>⌘K</code> command palette trigger, Showreel quick-play CTA, and interactive 3D showcase cylinder.</em></sub>
</div>

<br />

> **30-Second Reviewer Walkthrough & Quick API Checks**
> - **Interactive UX Tour:** Visit **[kamrulislam.me](https://kamrulislam.me)** → click **Watch Showreel** for instant playback, press **`Ctrl + K` / `⌘K`** to open the monochrome command palette, filter the full archive at **[/projects?type=web](https://kamrulislam.me/projects?type=web)** by discipline or stack tag, and drag the **Before / After Color Grading Slider** & **Raw vs. Cleaned Audio A/B Monitor** on **[/services/video-editing](https://kamrulislam.me/services/video-editing)**.
> - **1-Click Live API & Dynamic OG Checks:** Inspect live JSON directly in your browser at **[`GET /api/projects`](https://kamrulislam.me/api/projects)**, stream the active PDF via **[`GET /api/cv/pdf`](https://kamrulislam.me/api/cv/pdf)**, or preview a dynamically generated `1200×630` OpenGraph card at **[`/projects/web/kamrul-islam-portfolio/opengraph-image`](https://kamrulislam.me/projects/web/kamrul-islam-portfolio/opengraph-image)**.

---

## Table of Contents

- [Project Overview & System Architecture](#project-overview--system-architecture)
- [Frontend Architecture & Features](#frontend-architecture--features)
  - [Key Features](#key-features)
  - [Application Routes](#application-routes)
  - [Performance & Security Highlights](#performance--security-highlights)
- [Backend REST API](#backend-rest-api)
  - [API Endpoints](#api-endpoints)
  - [Query Parameters](#query-parameters)
  - [Example JSON Responses](#example-json-responses)
  - [API Security & Engineering Highlights](#api-security--engineering-highlights)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
  - [Environment Variables](#environment-variables)
- [CI/CD & Deployment](#cicd--deployment)
- [Author](#author)

---

## Project Overview & System Architecture

This repository powers **[kamrulislam.me](https://kamrulislam.me)** as a single full-stack monorepo combining an editorial dark-mode portfolio frontend with a dedicated **Hono** REST API layer and an authenticated **Admin CMS** (`/admin`).

**What it solves & demonstrates:**
- **Multi-discipline presentation without clutter:** Unifies commercial video editing (supporting `16:9`, `9:16`, `1:1`, `4:3`, and `5:4` aspect ratios), AI-assisted content workflows, full-stack web apps, desktop/Tauri utilities, browser/CEP extensions, and IT operations behind one cohesive design system (`Gambarino` display serif + `Roboto Mono` + `Inter` + subtle analog film grain).
- **Zero-downtime content management:** A private Admin CMS handles project publishing, drag-and-drop homepage priority ordering, multi-image WebP screenshot galleries, draft live previews, versioned CV/Resume/Portfolio/Cover-Letter PDFs, client inquiries with private notes & CSV export, and privacy-friendly analytics.
- **Production-grade defense in depth:** Enforces strict CSP/HSTS/COOP/CORP headers, server-side Supabase Auth + `admin_users` allowlist checks, CSRF origin validation, Zod v4 schema validation, Upstash Redis sliding-window rate limiting, PostgreSQL RLS, and binary magic-byte upload inspection.

```mermaid
flowchart LR
  Visitor["Visitor / Recruiter Browser"] -->|"HTTPS + Security Headers"| Proxy["Next.js 16 Proxy & App Router"]
  Admin["Signed-In Admin"] -->|"HttpOnly Session Cookie"| Proxy

  subgraph Monorepo["Next.js 16 + Hono Full-Stack Monorepo (Netlify)"]
    Proxy -->|"SSG / ISR Pages + Dynamic OG"| Pages["Public Pages & Admin CMS UI"]
    Proxy -->|"REST Requests /api/*"| HonoAPI["Hono v4 API Router (/api/[[...route]])"]
    HonoAPI -->|"Zod v4 Validation + CSRF Guard"| Services["Domain Services (Projects, CV, Inquiries, Analytics)"]
  end

  Services -->|"PostgreSQL + RLS + RPCs"| SupabaseDB["Supabase PostgreSQL & Auth"]
  Services -->|"WebP Screenshots & PDFs"| SupabaseStorage["Supabase Storage Buckets"]
  Services -->|"Sliding-Window Rate Limits"| Upstash["Upstash Redis (with Memory Fallback)"]
  Services -->|"Transactional Emails + Auto-Reply"| Resend["Resend + React Email"]

  GitHub["GitHub (kamru1i/portfolio: main)"] -->|"Push Auto-Deploy"| Netlify["Netlify Production Hosting"]
```

---

## Frontend Architecture & Features

### Key Features

| Area | Capabilities | Engineering Highlights |
| --- | --- | --- |
| **Editorial Hero & Motion** | Fast first-visit intro curtain (`450ms` hold / `950ms` total with click/`Esc` skip), scramble-reveal headline, interactive 3D showcase cylinder, dedicated `Watch Showreel` quick-play CTA, and live Asia/Dhaka clock. | Uses `motion/react` `LazyMotion` (`domAnimation`), Lenis smooth scrolling with automatic modal scroll lock, and `prefers-reduced-motion` compliance. |
| **Searchable Projects Archive (`/projects`)** | Instant multi-token search (`?q=`), Video format pills (`16:9`, `9:16`, `1:1`, `4:3`, `5:4`), Web & Tech discipline pills (`Full-Stack`, `Desktop & Extensions`, `WordPress`, `AI & Tools`, `IT & Systems`), and clickable `#TechStack` chips. | Bidirectional URL query-param synchronization (`?type=&q=&format=&category=&tag=`), 13-subtype taxonomy inference (`src/lib/project-taxonomy.ts`), and zero-reload client filtering. |
| **Dynamic Case Studies & Galleries** | Per-project `01 // Challenge`, `02 // Solution`, `03 // Impact` bento cards, discipline-tailored highlights, fullscreen lightbox gallery (`Esc` / `←` / `→`), `Previous` / `Next` project navigation, and one-click `Copy Link` toast. | Auto-generated per-slug `1200×630` PNG OpenGraph cards via Next.js 16 `opengraph-image.tsx`, JSON-LD (`CreativeWork`, `VideoObject`, `BreadcrumbList`), and backward-compatible metadata fallback. |
| **Zero-Lag Web Preview Modal** | Instant WebP screenshot stage on open (`0` iframes in DOM by default), `Desktop` / `Mobile (375px)` device frame toggle, multi-screenshot carousel, and opt-in click-to-load sandboxed `Live Site` embed. | Preserves Core Web Vitals and modal open speed while still offering interactive live previews on demand when `canEmbed` is enabled. |
| **Interactive Post-Production Proof** | Draggable & keyboard-accessible **Before (Flat S-Log3) vs. After (Final Grade)** split slider and live **A · Raw Audio vs. B · Cleaned Mix** mastering monitor on `/services/video-editing` and `/services/ai-assisted-content`. | Zero-payload Web Audio API real-time A/B filter crossfade with live 24-bar level visualizer and `-38 dB` / `-78 dB` noise floor & `-14 LUFS` telemetry. |
| **Global Command Palette (`Ctrl/Cmd + K`)** | Monochrome keyboard-first launcher accessible from any page or the header `⌘K` pill to jump to projects, services, CV, GitHub, WhatsApp, or copy `hello@kamrulislam.me`. | Lazily fetches `/api/projects` only on first open (zero initial payload impact) with full `↑` / `↓` / `Enter` / `Esc` keyboard navigation. |
| **Private Admin CMS (`/admin`)** | Executive overview, drag-and-drop & `↑`/`↓` homepage priority reordering, unpublished Draft Live Preview (`?preview=draft`), cookie-free engagement analytics, multi-document PDF manager, inquiry private notes & CSV export, and self-service password reset/rotation. | Protected by server-side `proxy.ts` + `verifyAdminSession()` (`supabase.auth.getUser()` + `admin_users` table), SWR revalidation, Base UI accessible dialogs, and trigger-safe batch priority reordering. |

### Application Routes

| Route | Layout | Access | Description |
| --- | --- | --- | --- |
| `/` | Root (`Navigation` + `CurtainFooter`) | Public (ISR `60s`) | Hero 3D cylinder, Showreel quick-play, Selected Works tabs, Manifesto, Services, Live-Synced Milestones/Odometer Counters, and FAQ. |
| `/projects` | Root | Public (ISR `60s`) | Full searchable Video & Web/Tech archive with URL-synced search, discipline pills, format filters, and tech-stack tags. |
| `/projects/[slug]` | Redirector | Public | Legacy slug resolver redirecting cleanly to `/projects/video/[slug]` or `/projects/web/[slug]`. |
| `/projects/video/[slug]` | Root | Public (or Admin Draft) | Aspect-aware video player, Challenge/Solution/Impact bento, highlights, lightbox stills gallery, Copy Link, and Prev/Next nav. |
| `/projects/web/[slug]` | Root | Public (or Admin Draft) | Hero screenshot showcase, live/GitHub CTAs, Challenge/Solution/Impact bento, highlights, lightbox gallery, Copy Link, and Prev/Next nav. |
| `/projects/{web,video}/[slug]/opengraph-image` | Route Image | Public (Dynamic PNG) | Branded `1200×630` PNG OpenGraph card generated per project slug via `next/og`. |
| `/services/[slug]` | Root | Public (SSG) | Detailed capability pages (`video-editing`, `ai-assisted-content`, `web-development`, `it-support`) with interactive Post-Production Proof on Video & AI pages. |
| `/milestones/education` & `/milestones/education/[slug]` | Root | Public (SSG) | Academic qualifications overview and per-degree detail pages (`bsc-cse`, `hsc`, `ssc`). |
| `/milestones/experience/[slug]` | Root | Public (SSG) | Detailed career milestone pages across IT management, video production, and frontend engineering roles. |
| `/cv` | Root | Public (ISR `60s`) | Embedded PDF viewer and one-click download for the active published Curriculum Vitae. |
| `/contact-us` | Root | Public (Static) | Multi-field project inquiry form with `?service=` query sync, honeypot protection, and instant email + inbox backup. |
| `/admin/login` | Admin Auth | Public | Administrator sign-in plus inline **Forgot password?** Supabase email recovery trigger. |
| `/admin/reset-password` | Admin Auth | Public (Token-Gated) | Supabase password recovery callback supporting PKCE `?code=` and hash `#access_token=` flows with `admin_users` allowlist check. |
| `/admin` | Admin Sidebar Shell | Protected (Admin) | Executive overview, Engagement Pulse analytics, Featured Lineup, full Projects Manager, and drag-and-drop priority reordering. |
| `/admin/projects/new` & `/admin/projects/[id]/edit` | Admin Sidebar Shell | Protected (Admin) | Video & Web project editor with subtype taxonomy, case study fields, WebP multi-image gallery uploader, auto video metadata resolver, and `Preview Draft` link. |
| `/admin/inquiries` | Admin Sidebar Shell | Protected (Admin) | Client inquiry inbox with status tabs, inline private `admin_notes`, search, and formula-safe RFC-4180 CSV export. |
| `/admin/cv` | Admin Sidebar Shell | Protected (Admin) | Multi-category PDF manager (`Curriculum Vitae`, `Resume`, `Portfolio`, `Cover Letter`) with version history and live publish toggle. |
| `/admin/security` | Admin Sidebar Shell | Protected (Admin) | In-app admin password rotation (requiring current password verification) and recovery email dispatch utility. |

### Performance & Security Highlights

- **Verified Production Build (Next.js 16.5.3 Turbopack):** Compiled in **`4.7s`**, TypeScript verified with **`0` errors**, ESLint **`0` warnings/errors**, and **`67/67`** static/SSG routes prerendered cleanly (`38` JS chunks totaling `1589.1 KB` raw across public + admin routes; largest shared chunk `223.9 KB`).
- **Zero Known Security Vulnerabilities:** `pnpm audit` reports **`0` vulnerabilities** across all production and development dependencies.
- **Hardened HTTP Security Headers (`next.config.mjs` & `netlify.toml`):** Enforces strict `Content-Security-Policy`, `Strict-Transport-Security` (2-year preload), `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cross-Origin-Resource-Policy: same-site`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and restrictive `Permissions-Policy`.
- **Fail-Closed Auth & Input Hygiene:** Server-side `src/proxy.ts` and `verifyAdminSession()` validate JWTs directly against Supabase Auth (`getUser()`) plus the `admin_users` table; all URLs are sanitized against `javascript:` / unsafe protocols (`src/lib/url-utils.ts`), CSV exports neutralize Excel formula injection (`src/lib/inquiry-csv.ts`), and JSON-LD output escapes HTML script boundaries (`serializeJsonLd`).

---

## Backend REST API

All API endpoints are served by a single **Hono v4** application mounted at [`src/app/api/[[...route]]/route.ts`](src/app/api/%5B%5B...route%5D%5D/route.ts) under `/api/*`.

### API Endpoints

| Method | Endpoint | Access | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/projects` | Public | Returns cached published Video & Web projects sorted by priority and recency (`30s` memory cache + `s-maxage=60`). | `200`, `500` |
| `POST` | `/api/contact` | Public (Rate-Limited) | Validates contact inquiry with Zod + honeypot, sends HTML/text emails via Resend + React Email, and saves backup to Supabase `contact_inquiries`. | `200`, `400`, `413`, `429`, `500`, `502` |
| `GET` | `/api/cv/pdf` | Public (`preview=1` Admin) | Streams or downloads the active published PDF document (`cv`, `resume`, `portfolio`, `cover-letter`) and records anonymous download count. | `200`, `401`, `404`, `500` |
| `POST` | `/api/analytics/track` | Public (Rate-Limited) | Records anonymous, cookie-free increments for `project_view`, `video_play`, or `cv_download` via Supabase `SECURITY DEFINER` RPC. | `202`, `400`, `429` |
| `GET` | `/api/admin/auth/session` | Public Probe | Returns `{ isAdmin: boolean }` and syncs non-sensitive `admin_ui_hint` cookie without leaking user IDs or email. | `200` |
| `POST` | `/api/admin/auth/login` | Public (CSRF + Rate-Limited) | Authenticates against Supabase Auth + `admin_users` allowlist (`8` failed attempts / `15m` limit). | `200`, `400`, `401`, `403`, `429`, `500` |
| `POST` | `/api/admin/auth/logout` | Public (CSRF) | Signs out Supabase session cookies and clears `admin_ui_hint`. | `200`, `403` |
| `POST` | `/api/admin/auth/forgot-password` | Public (CSRF + Rate-Limited) | Sends Supabase recovery email redirecting to `/admin/reset-password` (`5` requests / `15m` limit; non-enumerating response). | `200`, `400`, `403`, `429`, `500` |
| `POST` | `/api/admin/auth/reset-password` | Recovery Token (CSRF + Rate-Limited) | Exchanges PKCE `code` or recovery tokens, verifies `admin_users` membership, and updates password. | `200`, `400`, `401`, `403`, `429`, `500` |
| `POST` | `/api/admin/auth/change-password` | Admin (CSRF) | Re-verifies current password and rotates password for the signed-in admin. | `200`, `400`, `401`, `403`, `500` |
| `GET` | `/api/admin/analytics` | Admin | Returns aggregated engagement totals (`projectViews`, `videoPlays`, `cvDownloads`) and top-performing works. | `200`, `401`, `500` |
| `GET` | `/api/admin/projects` | Admin | Paginated, searchable, filterable list of all published and draft projects. | `200`, `401`, `500` |
| `POST` | `/api/admin/projects` | Admin (CSRF) | Creates a Video or Web project with Zod validation, auto video metadata lookup, priority shifting, and ISR cache invalidation. | `201`, `400`, `401`, `403` |
| `POST` | `/api/admin/projects/reorder` | Admin (CSRF) | Trigger-safe batch priority reorder (`1..N`) for `video` or `web` discipline and cache invalidation. | `200`, `400`, `401`, `403` |
| `GET` | `/api/admin/projects/:id` | Admin | Loads a single project record by UUID. | `200`, `401`, `404`, `500` |
| `PUT` | `/api/admin/projects/:id` | Admin (CSRF) | Updates full project details, case study narrative, highlights, gallery, and priority. | `200`, `400`, `401`, `403` |
| `PATCH` | `/api/admin/projects/:id` | Admin (CSRF) | Toggles or sets `is_published` status and `published_at` timestamp. | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/admin/projects/:id` | Admin (CSRF) | Permanently deletes a project and revalidates public routes. | `200`, `400`, `401`, `403` |
| `POST` | `/api/admin/resolve-video` | Admin (CSRF) | SSRF-guarded metadata & thumbnail resolver for YouTube, Vimeo, TikTok, Instagram, and Facebook URLs. | `200`, `400`, `401`, `403` |
| `POST` | `/api/admin/upload-screenshot` | Admin (CSRF) | Uploads `PNG`/`JPG`/`WebP`/`AVIF` (max `8 MB`) with binary magic-byte signature validation to Supabase Storage. | `201`, `400`, `401`, `403`, `500` |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/cv` | Admin (CSRF on writes) | Lists, uploads (max PDF validation), publishes/updates metadata, or deletes versioned CV/Resume/Portfolio/Cover Letter PDFs. | `200`, `201`, `400`, `401`, `403`, `500` |
| `GET` / `PATCH` / `DELETE` | `/api/admin/inquiries` & `/api/admin/inquiries/:id` | Admin (CSRF on writes) | Lists client inquiries, updates `status` (`unread`/`read`/`replied`/`archived`) and/or private `admin_notes`, or deletes records. | `200`, `400`, `401`, `403`, `500` |

### Query Parameters

| Parameter | Endpoint / Route | Type / Values | Default | Description |
| --- | --- | --- | --- | --- |
| `type` | `GET /api/cv/pdf`, `GET /api/admin/cv` | `cv` \| `resume` \| `portfolio` \| `cover-letter` | `cv` | Selects which document category to stream or list. |
| `download` | `GET /api/cv/pdf` | `1` \| `true` | inline | Forces `Content-Disposition: attachment` and records a `cv_download` metric. |
| `preview` & `id` | `GET /api/cv/pdf` | `preview=1` + UUID `id` | — | Admin-only preview of an unpublished document version. |
| `page` / `pageSize` | `GET /api/admin/projects` | Integer (`page >= 1`, `1..500`) | `1` / `50` | Controls admin project pagination window. |
| `type` / `status` / `sort` | `GET /api/admin/projects` | `all` \| `video` \| `web` · `all` \| `published` \| `draft` · `priority` \| `newest` \| `title` | `all` / `all` / `priority` | Filters and orders projects in the CMS API. |
| `q` | `GET /api/admin/projects` & `/projects` | String (max `100` chars on API) | `""` | Searches across title, client, description, tags, tools, and subtype. |
| `format` / `category` / `tag` | `/projects` | Aspect ratio · discipline key · tag string | `all` | Deep-linkable client filters synchronized with the URL query string. |
| `preview` | `/projects/{web,video}/[slug]` | `draft` | — | Renders unpublished draft case study exclusively for signed-in admins. |

### Example JSON Responses

**`200 OK` — `GET /api/projects`**

```json
{
  "projects": [
    {
      "id": "e5872acb-1377-4f6d-8213-b84afe7ee03a",
      "slug": "nexa-apparel-sourcing-bd",
      "type": "web",
      "title": "Nexa Apparel Sourcing BD",
      "client": "Nexa Apparel Sourcing BD",
      "year": "2026",
      "role": "Full-Stack Developer",
      "deliverables": ["Website", "Domain Setup", "Hosting Setup"],
      "tools": ["Laravel", "Php", "HTML5", "CSS3"],
      "format": "16:9",
      "liveUrl": "https://nexaapparelsourcingbd.com/",
      "canEmbed": false,
      "previewMode": "fallback",
      "published": true,
      "manualPriority": 1
    }
  ]
}
```

**`202 Accepted` — `POST /api/analytics/track`**

```json
{
  "ok": true
}
```

**`400 Bad Request` / `401 Unauthorized` / `429 Too Many Requests` Error Payloads**

```json
// 400 Bad Request (Zod validation failure)
{ "error": "A valid email address is required." }

// 401 Unauthorized (Protected /api/admin/* route without verified admin session)
{ "error": "Unauthorized: Admin privileges required." }

// 429 Too Many Requests (Sliding-window rate limit exceeded)
{ "error": "Too many sign-in attempts. Please wait 15 minutes before trying again." }
```

### API Security & Engineering Highlights

- **Centralized CSRF Origin Guard:** Every mutating `/api/admin/*` request (`POST`, `PUT`, `PATCH`, `DELETE`) verifies `Origin` / `Referer` against trusted hosts (`kamrulislam.me`, `NEXT_PUBLIC_SITE_URL`, or `localhost` in dev), returning `403 Forbidden` on untrusted origins.
- **Bounded JSON Parsing & Zod v4 Schemas:** Enforces strict `64 KB` admin JSON limits (`32 KB` on `/api/contact`) and explicit field whitelisting to prevent mass assignment.
- **Distributed Rate Limiting:** Backed by `@upstash/ratelimit` + `@upstash/redis` (with automatic in-memory fallback when Upstash env vars are omitted) across contact submissions (`5/10m`), admin logins (`8/15m`), password resets (`5/15m`), and analytics beacons (`60/5m`).
- **Database RLS & Security-Definer RPCs:** All Supabase tables enable Row Level Security; anonymous analytics writes go exclusively through a parameterized `increment_portfolio_metric` RPC with `SET search_path = ''`, while `SELECT` remains restricted to `public.is_admin()`.
- **Binary Upload Integrity:** Screenshot uploads verify real file header magic bytes (`PNG`, `JPEG`, `WebP`, `AVIF`) server-side in addition to MIME checks and `8 MB` size caps.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework & Language** | Next.js `16.5.3` (App Router, Turbopack, ISR/SSG, `next/og`), React `19.3.1`, TypeScript `6.0.3` |
| **Styling & UI Primitives** | Tailwind CSS `4.3.5`, `@base-ui/react`, `class-variance-authority`, `tailwind-merge`, `clsx`, `lucide-react`, `sonner` |
| **Motion & Scroll** | Motion (`motion/react` `15.0.4`), Lenis (`1.3.32`), custom Web Audio API synthesis, HTML5 Drag-and-Drop |
| **Backend & Validation** | Hono `4.13.28`, Zod `4.6.7`, SWR `2.5.1` |
| **Database, Auth & Storage** | Supabase (`@supabase/supabase-js` `2.121.0`, `@supabase/ssr` `0.12.7`), PostgreSQL + RLS + SQL Migrations |
| **Email & Rate Limiting** | Resend `6.51.2`, React Email `6.11.23`, Upstash Redis `1.41.1` & Upstash Ratelimit `2.2.4` |
| **Testing & Quality** | Vitest `5.1.2` (`44` unit tests), Playwright `1.66.1` (`4` Desktop + Mobile E2E tests), ESLint `9.39.5` |

---

## Project Structure

```text
.
├── docs/
│   ├── preview.png                      # Verified 1280×900 live desktop preview
│   ├── admin-dashboard-setup.md         # Admin onboarding & Supabase setup guide
│   └── audit/                           # Security, architecture, performance & QA logs
├── e2e/
│   └── portfolio.spec.ts                # Playwright Desktop & Mobile Chrome E2E suite
├── public/
│   ├── fonts/                           # Self-hosted Gambarino, Roboto Mono & Inter WOFF2
│   └── images/                          # WebP hero gallery, service visuals & OG cards
├── scripts/
│   ├── seed-projects.mjs                # Optional offline Supabase project seeder
│   └── verify-seo.mjs                   # SEO & metadata verification helper
├── src/
│   ├── proxy.ts                         # Next.js 16 edge proxy guarding /admin/* sessions
│   ├── app/
│   │   ├── api/[[...route]]/route.ts    # Hono v4 catch-all REST API entrypoint
│   │   ├── admin/                       # Login, Reset Password & protected (dashboard) CMS
│   │   ├── projects/                    # Archive + Video/Web detail pages & dynamic OG cards
│   │   ├── services/[slug]/             # 4 service detail pages + Post-Production Proof
│   │   ├── milestones/                  # Education & career experience detail pages
│   │   ├── cv/                          # Public PDF viewer & download page
│   │   └── contact-us/                  # Project inquiry page
│   ├── components/
│   │   ├── admin/                       # Executive Overview, Sidebar Shell & Project Editor
│   │   ├── common/                      # IntroCurtain, CommandPalette, AnalyticsViewTracker, FilmGrain
│   │   ├── hero/                        # HeroSection, HeroTitle & Rotating3DCylinder
│   │   ├── services/                    # PostProductionProof (Grading Slider & Audio A/B)
│   │   ├── works/                       # ProjectsPageContent, Modals, Gallery Lightbox & Share Button
│   │   └── ui/                          # Base UI / shadcn-style dark theme primitives
│   ├── emails/                          # React Email templates & rendering tests
│   ├── lib/                             # Domain services, taxonomy, CSV exporter, rate limiting, OG renderer
│   ├── server/hono/                     # Hono app, Zod schemas, contact & upload routes
│   └── types/                           # Supabase database types & normalized project mappers
├── supabase/
│   ├── migrations/                      # 13 versioned PostgreSQL schema, RLS & RPC migrations
│   └── seed.sql                         # Optional initial seed SQL
├── netlify.toml                         # Netlify security headers & secrets scan config
├── next.config.mjs                      # Next.js image allowlist, rewrites & CSP headers
└── package.json                         # pnpm 12 scripts & verified dependency manifest
```

---

## Local Development Setup

### Prerequisites

- **Node.js** `>= 20.9.0` (project `.nvmrc` pins **Node 24 LTS**)
- **pnpm** `12.x` (`corepack enable` uses `pnpm@12.15.0` from `package.json`)
- A **Supabase** project (optional for local UI preview — public pages fall back gracefully to `src/lib/portfolio-data.ts` when Supabase env vars are omitted)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/kamru1i/portfolio.git
cd portfolio

# 2. Install dependencies
pnpm install

# 3. Create your local environment file
cp .env.example .env.local
# Fill in your Supabase, Resend, and optional Upstash Redis credentials in .env.local

# 4. Start the development server (http://localhost:3000)
pnpm run dev
```

### Verification & Build Commands

```bash
pnpm exec tsc --noEmit   # TypeScript type-checking
pnpm run lint            # ESLint static analysis
pnpm run test            # Vitest unit test suite (9 files / 44 tests)
pnpm run build           # Optimized production build (Next.js 16 Turbopack)
pnpm run test:e2e        # Playwright Desktop + Mobile Chrome E2E suite (4 tests)
pnpm run start           # Serve production build on http://localhost:3000
```

### Environment Variables

Use `.env.example` as your starting template (never commit `.env.local` or secret keys):

| Variable | Required | Description | Example / Default |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Canonical public origin used for metadata, canonical URLs, and CSRF/reset redirects. | `https://kamrulislam.me` |
| `NEXT_PUBLIC_SUPABASE_URL` | For CMS / DB | Supabase project API URL. | `https://your-project-ref.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | For CMS / DB | Supabase public publishable / anon API key. | `eyJhbGci...your_publishable_key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional (Scripts only) | Offline service role key used strictly by `scripts/seed-projects.mjs`. Never expose publicly. | `your_service_role_key_here` |
| `RESEND_API_KEY` | For Email | Resend API key for contact form notifications and auto-replies. | `re_your_api_key_here` |
| `CONTACT_TO_EMAIL` | For Email | Inbox address receiving contact form submissions. | `your_inbox@example.com` |
| `CONTACT_FROM_EMAIL` | For Email | Verified Resend sender address for incoming inquiry alerts. | `"Your Name <contact@yourdomain.com>"` |
| `AUTOREPLY_FROM_EMAIL` | Optional | Verified no-reply sender address for automatic client receipt emails. | `"Your Name (No-Reply) <noreply@yourdomain.com>"` |
| `UPSTASH_REDIS_REST_URL` | Optional | Distributed Upstash Redis REST URL for cross-instance rate limiting (falls back to memory). | `https://your-db.upstash.io` |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Upstash Redis REST authentication token. | `your_upstash_token_here` |
| `NEXT_PUBLIC_FB_APP_ID` | Optional | Optional Facebook App ID metadata tag for OpenGraph sharing. | `""` |

---

## CI/CD & Deployment

- **Production Hosting (Netlify):** Connected directly to the `main` branch of `github.com/kamru1i/portfolio`. Pushing to `main` triggers an automatic Netlify production build running `pnpm run build` on Node 24 LTS (`.nvmrc`).
- **Security Headers & Secrets Scan (`netlify.toml`):** Applies full CSP, HSTS, COOP, CORP, and Permissions-Policy headers across `/*` while scoping Netlify's secrets scanner to omit intentionally public `NEXT_PUBLIC_*` keys and `.next/cache/**`.
- **Database Migrations (`supabase/migrations/`):** Contains 13 chronological, idempotent PostgreSQL migrations covering projects, aspect ratios, priority shift triggers, CV document storage buckets, case studies & galleries, Row Level Security hardening, private inquiry notes, and privacy-friendly analytics RPCs.
- **Auth Redirect Allowlist:** When deploying password recovery (`/admin/reset-password`), add `https://kamrulislam.me/admin/reset-password` to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.

---

## Author

**Kamrul Islam** (`@kamru1i`)  
*Video Editor · AI-Assisted Content Creator · Full-Stack Web Developer · IT Specialist*  
Based in Chittagong, Bangladesh · Available Worldwide

- **Live Portfolio:** [kamrulislam.me](https://kamrulislam.me)
- **GitHub:** [github.com/kamru1i](https://github.com/kamru1i)
- **LinkedIn:** [linkedin.com/in/kamru1i](https://www.linkedin.com/in/kamru1i/)
- **YouTube:** [youtube.com/@kamru1iYT](https://www.youtube.com/@kamru1iYT)
- **Email:** [hello@kamrulislam.me](mailto:hello@kamrulislam.me)
