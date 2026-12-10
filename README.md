# postweekly

**A week of Instagram posts. Done in minutes.**

postweekly turns a product brand's catalogue into a ready-to-publish Instagram content calendar. You add your products once. The app learns your brand's voice and writes a full week of posts: on-brand captions, scroll-stopping hooks and AI product photography. It schedules them to your posting rhythm and publishes them straight to Instagram.

![postweekly: AI-generated week of posts](docs/screenshots/07-weekly-posts.jpg)

---

## Walkthrough

### 1. Sign in with a one-time code
No passwords. Enter your email and postweekly sends you a code.

![Sign in](docs/screenshots/01-login.jpg)

### 2. Set up your brand
Give it a name, a short description and a tone.

![Brand setup](docs/screenshots/02-brand-setup.jpg)

### 3. Teach it your audience
A 6-step onboarding covers who you sell to, your market, caption language, CTA style, keywords and your posting rhythm.

![Onboarding: who do you sell to](docs/screenshots/03-onboarding.jpg)

### 4. Add your products
Upload up to 5 photos per product. Every AI image is built from these real photos.

| Empty library | Adding a product |
| --- | --- |
| ![Products](docs/screenshots/04-products-empty.jpg) | ![Add product](docs/screenshots/05-add-product.jpg) |

### 5. Generate the week
One click. postweekly writes each day's caption and creates each image, with live progress.

![Generating posts](docs/screenshots/06-generating.jpg)

### 6. Review a week of ready posts
Each day gets a different content angle: Product, Lifestyle, Feature, Social Proof, Brand Story. Rewrite any post or approve it.

![This week's content](docs/screenshots/07-weekly-posts.jpg)

### 7. Open, edit, approve
Open any post to check the full image and caption, edit it inline, then approve.

![Post review](docs/screenshots/08-post-review.jpg)

### 8. See it on the calendar
Approved posts drop into their slots. Switch between week and month views.

![Calendar view](docs/screenshots/09-calendar.jpg)

### 9. Track consistency
The dashboard shows your products, this week's posts, approvals, a posting-activity heatmap with streaks, and your connected Instagram and Facebook accounts.

![Dashboard](docs/screenshots/10-dashboard.jpg)

---

## Why

Small D2C and product brands know they should post consistently, but every post takes a shoot, a caption, hashtags and a reminder to hit publish. postweekly does that loop for them. The founder's job shrinks to **review → approve → done**.

## Features

- **Passwordless sign-in.** Email one-time code, no passwords.
- **Brand onboarding.** Set brand vibe, target audience, market, caption language (English, Hinglish, Hindi, global English), CTA style, keywords to weave in and a "do not say" list.
- **Website ingestion.** Paste your site URL and an LLM pulls out a brand summary, tone and key product claims.
- **Product library.** Upload products and their photos. These are the source images every post is built from.
- **One-tap weekly plans.** Pick products, a frequency (3/week, 5/week, daily, twice daily), a goal (stay consistent, launch, sales, brand building) and an optional focus product. postweekly generates the whole batch.
- **AI captions and hooks.** Captions follow the brand profile and draw on a curated library of proven Instagram hooks.
- **AI product photography.** Your real product photo is restyled into six content categories (Product, Lifestyle, Feature, Social Proof, Brand Story, Offer). The product, logo and colours stay exactly as they are.
- **Review flow.** Edit posts with chat ("make it shorter", "more playful"). Regenerate the caption, the image or both, park posts or approve them into the queue.
- **Schedule and calendar.** Approved posts go into morning or evening slots from the brand's posting rhythm.
- **Instagram publishing.** Connect an Instagram Business account with OAuth and publish with the Graph API. A live progress ticker can run in the background.
- **Insights and streaks.** Instagram insights and a posting streak on the dashboard, with a notification bell for publish events.
- **Download and copy.** Download any post image or copy its caption to post by hand.

## How it works

```mermaid
flowchart LR
    A[Sign in with email OTP] --> B[Brand onboarding<br/>vibe · audience · language · cadence]
    B --> C[Optional: ingest website<br/>LLM brand summary]
    C --> D[Add products + photos]
    D --> E[Generate weekly plan]
    E --> F{For each slot}
    F --> G[LLM caption + hook]
    F --> H[AI image from product photo<br/>styled by category]
    G --> I[Draft posts]
    H --> I
    I --> J[Review: edit via chat,<br/>regenerate, park or approve]
    J --> K[Queue / schedule<br/>morning & evening slots]
    K --> L[Publish to Instagram<br/>Graph API]
    L --> M[Insights, streaks,<br/>next batch]
    M --> E
```

### The post lifecycle

```
draft ──approve──▶ approved ──schedule──▶ scheduled ──publish──▶ published
  │
  └──park──▶ parked (kept, hidden from review)
```

A brand can't generate its next batch while unreviewed drafts are waiting (the "batch gate"), so the queue never piles up unseen.

### Generating a plan (backend)

1. `POST /api/plans/:brandId/generate` checks the request (products, frequency, goal, weeks, week offset).
2. `buildSchedule` turns the frequency and the brand's posting times into concrete slots.
3. For each slot the generator picks a product and a content category, then:
   - samples hooks from `src/hooks/first_50_hooks.csv`,
   - calls the **text LLM** with the full brand profile to write the caption,
   - calls the **image model** to restyle the product photo for that category.
4. Generated images go to `public/uploads/` and the posts are saved as `draft`.
5. If anything fails, the half-built plan is rolled back.

### LLM provider chain

`backend/src/utils/llm.ts` puts all text generation behind one interface with automatic fallback:

| Order | Provider | Used for |
| --- | --- | --- |
| 1 | **Google Gemini** (`GEMINI_MODEL`, `GEMINI_IMAGE_MODEL`) | captions, rewrites, brand extraction, image generation/editing |
| 2 | **Azure OpenAI** (`AZURE_OPENAI_*`) | captions, image generation/editing |
| 3 | **Grok on Azure** (`AZURE_GROK_*`) | text-only fallback |

Set `LLM_PROVIDER` to `gemini`, `azure` or `grok` to change the preferred order.

## Tech stack

| Layer | Tech |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, React Router 6 |
| UI | Tailwind CSS, Radix UI primitives, shadcn-style components, lucide-react icons, sonner toasts |
| Data fetching | TanStack Query v5 |
| Backend | Bun runtime, Hono web framework |
| Auth | better-auth with the email-OTP plugin; Nodemailer (Resend SMTP) for delivery |
| Database | Prisma ORM on SQLite |
| Validation | Zod (shared shapes on client and server) |
| AI | Google Gemini (text + image), Azure OpenAI (text + image), Grok (text fallback) |
| Social | Instagram Graph API (OAuth, media containers, publish, insights) |
| Utilities | date-fns, clsx, tailwind-merge, class-variance-authority |

## Project structure

```
postweekly/
├── src/                      # React frontend
│   ├── pages/                # Login, VerifyOtp, Dashboard, Plan, Schedule, Products, Profile
│   ├── components/
│   │   ├── brand/            # Onboarding + brand setup
│   │   ├── plan/             # Post grid, preview, queue, edit-via-chat, publish ticker, calendar
│   │   ├── analytics/        # Instagram insights, post streak
│   │   ├── layout/           # App shell, notification bell
│   │   └── ui/               # Base UI components
│   ├── hooks/                # Data hooks + first_50_hooks.csv (hook library)
│   ├── contexts/             # Notifications
│   └── lib/                  # API client, auth client
├── backend/
│   ├── prisma/schema.prisma  # User, Brand, Product, Plan, Post, Instagram/Facebook connections
│   └── src/
│       ├── index.ts          # Hono app + route mounting
│       ├── auth.ts           # better-auth (email OTP)
│       ├── routes/           # brands, products, product-images, plans, posts, ai, instagram
│       └── utils/            # llm, gemini, azure-openai, grok, image-generation, captions, hooks
└── public/uploads/           # Product photos + generated post images
```

## Data model

```
User ─┬─< Brand ─┬─< Product ──< ProductImage
      │          ├─< Plan ──< Post >── Product
      │          ├── InstagramConnection
      │          └── FacebookConnection
      ├─< Session
      └─< Account
```

## API overview

| Area | Endpoints |
| --- | --- |
| Auth | `/api/auth/*` (better-auth) |
| Brands | `GET/POST /api/brands`, `PATCH/DELETE /api/brands/:id`, `POST /:id/ingest-website`, `POST /:id/parse-posting-schedule`, change-email OTP |
| Products | `GET/POST /api/products/:brandId`, `PATCH/DELETE /:brandId/:productId`, `/api/product-images` |
| Plans | `GET /api/plans/:brandId`, `GET /:brandId/current`, `POST /:brandId/generate`, `POST /:brandId/generate-next-batch`, `DELETE /:planId` |
| Posts | `GET /api/posts/:postId/image`, `PATCH /:postId`, `POST /:postId/rewrite`, `DELETE /:postId` |
| AI | `POST /api/ai/caption` |
| Instagram | `GET /auth-url/:brandId`, `GET /callback`, `GET /status/:brandId`, `DELETE /disconnect/:brandId`, `POST /publish/:postId`, `GET /insights/:brandId` |
| Health | `GET /api/health` |

## Getting started

### Prerequisites

- Node.js 18+ (frontend)
- [Bun](https://bun.sh) (backend)
- A Gemini API key and/or Azure OpenAI deployment
- *(Optional)* A Meta app with Instagram Graph API access, plus a public HTTPS tunnel (e.g. ngrok) so Instagram can fetch post images

### 1. Install

```bash
npm install
cd backend && bun install
```

### 2. Configure `backend/.env`

```env
PORT=3000
USE_HTTP=true                 # omit to serve HTTPS with backend/key.pem + cert.pem
BETTER_AUTH_SECRET=change-me

# Email OTP (optional: without SMTP the code is printed to the backend console)
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
FROM_EMAIL=onboarding@resend.dev

# AI providers (configure at least one)
LLM_PROVIDER=gemini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.1-pro-preview
GEMINI_IMAGE_MODEL=gemini-3-pro-image
AZURE_OPENAI_ENDPOINT=
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_DEPLOYMENT_NAME=
AZURE_OPENAI_IMAGE_MODEL=

# Instagram publishing (optional)
INSTAGRAM_APP_ID=
INSTAGRAM_APP_SECRET=
INSTAGRAM_REDIRECT_URI=https://<your-tunnel>/api/instagram/callback
PUBLIC_BASE_URL=https://<your-tunnel>
```

### 3. Set up the database

```bash
cd backend
bun run db:push
```

### 4. Run

```bash
# terminal 1: API on :3000
cd backend && bun run dev

# terminal 2: web app on :8000 (proxies /api and /uploads to :3000)
npm run dev
```

Open <http://localhost:8000>, enter your email, and use the code from your inbox or the backend console.

## Scripts

| Where | Command | What it does |
| --- | --- | --- |
| root | `npm run dev` | Vite dev server on port 8000 |
| root | `npm run build` | Type-check + production build |
| backend | `bun run dev` | API with watch mode |
| backend | `bun run db:push` / `db:migrate` | Sync Prisma schema |
| backend | `bun run db:studio` | Browse the database |
