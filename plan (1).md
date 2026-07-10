# Portfolio Blog + Admin Portal — Implementation Plan

## 0. Scope & Ground Rules

- **Do not touch** the existing portfolio codebase/design/routes/components. All work is additive.
- New public routes: `/blog` (listing) and `/blog/:slug` (detail).
- New admin app/section: `/admin/*` (can be a separate Vite app or a route group in the existing frontend — recommend **separate app** so admin bundle/deps, e.g. antd, never ship to public visitors).
- New backend service: NestJS API, deployed independently, consumed by both the public portfolio (blog listing/detail, view tracking) and the admin app (auth + CRUD).

---

## 1. High-Level Architecture

```
portfolio (existing, untouched)  ──┐
                                    ├──> calls public blog endpoints (GET only)
admin-app (new, React)        ─────┤
                                    ├──> calls admin endpoints (auth required)
                                    │
                              backend-api (new, NestJS)
                                    │
                        ┌───────────┼───────────┐
                     MongoDB    Cloudinary   (JWT/cookies)
```

Repo layout suggestion:
```
/backend        -> NestJS API
/admin          -> React admin portal
/portfolio      -> existing site (untouched, only add blog pages + hero-image fetch)
```

---

## 2. Backend (NestJS)

### 2.1 Modules

- `AuthModule` — admin login, refresh, logout, guards, strategies
- `AdminModule` — admin user model (seed single admin or support multiple)
- `BlogModule` — CRUD, publish/unpublish, slug generation, view/click tracking
- `UploadModule` — Cloudinary upload wrapper (thumbnail + 2 content images, hero image)
- `AnalyticsModule` — visitor tracking, per-blog views/clicks, dashboard aggregation
- `HeroModule` — get/set current hero image (falls back to default if none set)
- `CommonModule` — Zod validation pipe, exception filters, logger, config service

### 2.2 Validation — Zod

- Use `nestjs-zod` (or a custom `ZodValidationPipe`) instead of class-validator.
- Define schemas per feature, e.g.:
  - `loginSchema` (email/username + password, min length, required messages)
  - `createBlogSchema` (title, slug, excerpt, content, thumbnail, contentImages[2], tags, status)
  - `updateBlogSchema` (partial of create)
  - `heroImageSchema`
- Schemas exported from `libs/schemas` so the **admin frontend can reuse the same shape** (via a shared package or duplicated types) for consistent client + server validation.
- Global `ZodValidationPipe` returns structured field-level errors: `{ field: string, message: string }[]` so the frontend can map them directly to Ant Design form item errors.

### 2.3 Auth — JWT via HTTP-only Cookies (cross-platform safe)

**Tokens**
- Access token: short-lived (e.g. 15 min), JWT signed with `ACCESS_TOKEN_SECRET`.
- Refresh token: long-lived (e.g. 7d), JWT signed with `REFRESH_TOKEN_SECRET`, stored hashed in MongoDB (per admin, allow rotation/revocation) and also set as an HTTP-only cookie.
- On refresh, rotate the refresh token (invalidate old, issue new) to protect against replay.

**Cookie configuration — the iOS/cross-device problem**

The classic bug: `SameSite=None; Secure` cookies get dropped by iOS Safari / WKWebView when frontend and backend are on **different domains** without a properly configured setup, and `Secure` cookies fail entirely over plain `http://localhost` in some mobile dev flows.

Plan:
1. **Production**: Serve admin frontend and API under the **same parent domain** (e.g. `admin.yoursite.com` and `api.yoursite.com`) — never cross-site with two unrelated domains. This alone avoids most iOS third-party-cookie blocking.
   - Cookie flags: `HttpOnly; Secure; SameSite=None; Path=/; Domain=.yoursite.com`
   - `SameSite=None` requires `Secure` (HTTPS) — enforced everywhere in prod.
2. **Development**: `http://localhost` cannot use `Secure` cookies reliably on some mobile browsers/simulators.
   - Detect environment via `NODE_ENV`/`COOKIE_SECURE` env flag:
     - Dev: `HttpOnly; SameSite=Lax; Secure=false`
     - Prod: `HttpOnly; SameSite=None; Secure=true`
   - When testing on a real iOS/Android device against a dev machine, use a tunneling tool (ngrok/Cloudflare Tunnel) to get an HTTPS URL — this is required for iOS Safari to accept `SameSite=None` cookies at all, and is the recommended way to reproduce/verify the iOS cookie issue before it hits production.
3. **Fallback strategy for stricter environments (in-app browsers, PWA installs on iOS)**: also return the access token in the JSON login response body and let axios keep it in memory (Zustand, not persisted) as a fallback header (`Authorization: Bearer`) in case the cookie truly cannot be set. The refresh token stays cookie-only + `HttpOnly`. This dual-mode (cookie primary, header fallback) is the safest cross-platform approach.
4. Centralize all cookie-writing in one `CookieService` so flag logic (`secure`, `sameSite`, `domain`) lives in exactly one place, read from `.env`.

**Guards**
- `JwtAuthGuard` (access token) protects all admin routes.
- `RefreshTokenGuard` only on `/auth/refresh`.
- `/auth/refresh` reads refresh cookie, verifies against hashed value in DB, issues new access + refresh pair.
- `/auth/logout` clears both cookies server-side (`res.clearCookie`) and revokes the stored refresh token hash in DB.

### 2.4 Cloudinary (Images)

- `UploadModule` uses `multer` (memory storage) → streams buffer to Cloudinary via SDK.
- Endpoints:
  - `POST /upload/blog-image` (single image, returns `{ url, publicId }`) — used for thumbnail and the 2 content images, called independently so the admin UI can show per-image upload progress.
  - `POST /upload/hero-image`
  - `DELETE /upload/:publicId` — cleanup when an image is replaced/removed or a blog is deleted (delete old Cloudinary assets to avoid orphaned storage).
- Store returned `url` + `publicId` in MongoDB (need `publicId` to delete/replace later).
- Validate file type/size server-side (e.g. jpg/png/webp, max 5MB) in addition to frontend checks.

### 2.5 MongoDB Schemas (Mongoose)

```
Admin { _id, email, passwordHash, refreshTokenHash, createdAt }

Blog {
  _id, title, slug (unique, indexed), excerpt, content (rich text/markdown/HTML),
  thumbnail: { url, publicId },
  contentImages: [ { url, publicId, position } ]   // exactly 2, placed inline in content
  tags: [String],
  status: 'draft' | 'published',
  views: Number (default 0),
  clicks: Number (default 0),
  publishedAt: Date | null,
  createdAt, updatedAt
}

HeroSetting { _id (singleton), imageUrl, publicId, isDefault: Boolean, updatedAt }

VisitorLog {
  _id, sessionId/ip-hash, path, blogId (optional),
  event: 'page_view' | 'blog_view' | 'blog_click',
  userAgent, createdAt
}
```

- Aggregate `VisitorLog` for dashboard stats (total visitors = distinct sessions, total views per blog, top blogs by views/clicks) via MongoDB aggregation pipelines — avoid storing running counters only, since raw logs allow re-aggregating by date range later.
- Keep denormalized `views`/`clicks` counters on `Blog` too, incremented atomically (`$inc`), for fast listing/sorting without a join.

### 2.6 Axios + Interceptors (server-to-server, if needed)

- If the backend itself calls any external API (or the admin panel talks to backend — see frontend section), wrap axios in a single instance:
  - Request interceptor: attach `Authorization` header fallback if present.
  - Response interceptor: on `401`, attempt one silent `/auth/refresh` call, then retry original request once; on second failure, force logout.

### 2.7 Public Blog Endpoints (no auth)

- `GET /blogs` — published only, paginated, filter by tag.
- `GET /blogs/:slug` — detail; increments `views` (+ logs `VisitorLog` blog_view) server-side.
- `POST /blogs/:slug/click` — optional explicit "click" tracking if clicks means something distinct from views (e.g. clicking from listing card).
- `GET /hero-image` — returns current hero image or `null`/default flag.

### 2.8 Admin Endpoints (JWT required)

- `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`
- `GET /admin/dashboard` — total visitors, total blogs, views/clicks per blog, top N blogs
- `GET /admin/blogs` (all statuses), `POST /admin/blogs`, `PATCH /admin/blogs/:id`, `DELETE /admin/blogs/:id`
- `PATCH /admin/blogs/:id/publish`, `PATCH /admin/blogs/:id/unpublish`
- `PUT /admin/hero-image`, `DELETE /admin/hero-image` (revert to default)

### 2.9 Environment Variables (`backend/.env`)

```
NODE_ENV=development|production
PORT=
MONGODB_URI=
ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
COOKIE_DOMAIN=            # empty in dev, .yoursite.com in prod
COOKIE_SECURE=false|true
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CORS_ORIGIN=              # comma-separated allowed origins (admin app, portfolio)
```

---

## 3. Admin Frontend (React)

### 3.1 Stack Wiring

- **React** (Vite) + **Tailwind** for layout/utility styling + **Ant Design** for form components, tables, modals, message/notification popups.
- **Zustand** store (`useAuthStore`) with `persist` middleware:
  - Persists: `admin { id, email }`, `isAuthenticated`, `accessTokenExpiry` (NOT the raw tokens themselves if avoidable — tokens live in the HTTP-only cookie; if the header-fallback mode is used, keep the access token in memory only, not in the persisted/localStorage part of Zustand, to reduce XSS exposure).
  - On app load: check persisted expiry → if near/expired, silently call `/auth/refresh` before rendering protected routes.
  - `logout()` action: calls `POST /auth/logout`, then clears Zustand persisted state entirely (`store.clear()` / reset to initial state) regardless of API call success.
- **Framer Motion** for page/section transitions, modal enter/exit, and image-upload progress animations.
- **lucide-react** for all icons (sidebar, buttons, status icons).
- **Axios instance** (`admin/src/lib/axios.ts`):
  - `withCredentials: true` (send cookies cross-origin in dev/prod as configured).
  - Request interceptor: attach in-memory access token as `Authorization` header (fallback path).
  - Response interceptor: on 401 → call refresh endpoint once → retry original request → on repeat failure, trigger `logout()` and redirect to `/admin/login`.

### 3.2 Pages / Sections

1. **Login Page**
   - Ant Design `Form` with Zod-based validation matching backend schema (via `@hookform/resolvers/zod` or manual `form.setFields` mapping).
   - Under-field errors: shown via Ant Design `Form.Item help/validateStatus`.
   - Global/auth errors (wrong credentials, network/server errors): Ant Design `message.error()` popup.
   - Disable submit + show loading spinner during request; framer-motion shake/fade on error.

2. **Dashboard**
   - Cards: Total Visitors, Total Blogs, Total Views/Clicks.
   - Table/list: Top Blogs (by views, by clicks) — Ant Design `Table` with sort.
   - Simple charts optional (Ant Design + a chart lib, or keep as stat cards for v1).

3. **Blog Management**
   - **List view**: Ant Design `Table` — columns: thumbnail, title, status (tag: draft/published), views, clicks, updatedAt, actions (edit/delete/publish-toggle).
   - **Create/Edit form**:
     - Title, slug (auto-generate from title, editable), excerpt, rich content editor (e.g. Tiptap/Quill) with a way to mark where the 2 inline images go.
     - Thumbnail upload + 2 content-image uploads, each with its own progress bar/spinner and success/error state (Ant Design `Upload` component customized, or manual axios `onUploadProgress` + framer-motion progress bar).
     - Zod validation: required title/slug/thumbnail/content, image type/size checks client-side mirroring server checks.
     - Submit button disabled while any image is still uploading; clear "Uploading image 2 of 3…" status text.
   - **Delete**: Ant Design `Modal.confirm` before calling delete (also deletes Cloudinary assets server-side).
   - **Publish/Unpublish**: single toggle action with optimistic UI + rollback on error.

4. **Hero Image Setting**
   - Shows current hero image (or "Using default" state) with upload/replace/reset-to-default controls.
   - Reset calls `DELETE /admin/hero-image`, which tells the portfolio's `GET /hero-image` to fall back to default.

### 3.3 Route Protection

- `ProtectedRoute` wrapper checks Zustand `isAuthenticated`; if false → redirect to `/admin/login`.
- Optionally guard at the layout level so all `/admin/*` except `/admin/login` require auth.

---

## 4. Portfolio-Side Additions (existing repo, additive only)

- `/blog` — listing page: fetch `GET /blogs` (published only), grid/list of cards (thumbnail, title, excerpt, date), pagination.
- `/blog/:slug` — detail page: fetch `GET /blogs/:slug`, render content with the 2 inline images placed per their stored `position`, fire view increment.
- Hero section: fetch `GET /hero-image` on load; if `null`/`isDefault`, keep rendering the existing default image exactly as today (no visual change); otherwise swap `src` to the returned Cloudinary URL.
- No existing components/routes/styles are modified — only new components/pages and one small conditional image-source read in the hero section.

---

## 5. Security Checklist

- Passwords hashed with bcrypt/argon2, never logged.
- Rate-limit `/auth/login` (e.g. `@nestjs/throttler`) to slow brute force.
- CORS locked to explicit origins from `.env`, `credentials: true`.
- Helmet for standard security headers.
- Refresh tokens stored hashed, rotated on use, revocable on logout.
- Input validation on both client (UX) and server (Zod, source of truth) — never trust client-only checks.
- Cloudinary uploads validated for MIME/type/size server-side before upload.

---

## 6. Suggested Build Order (Phases)

1. **Backend foundation**: Nest project, Mongo connection, `.env`, Auth module (login/refresh/logout + cookie logic), Zod validation pipe.
2. **Blog CRUD + Cloudinary upload** (admin endpoints) + public read endpoints.
3. **Analytics**: visitor/view/click logging + dashboard aggregation endpoint.
4. **Hero image** get/set endpoints.
5. **Admin frontend**: auth flow + Zustand + axios interceptors + login page.
6. **Admin frontend**: dashboard, blog list/create/edit/delete/publish, hero-image control.
7. **Portfolio additions**: blog listing + detail pages, hero-image conditional fetch.
8. **Cross-device/browser QA**: explicitly test cookie/auth flow on Chrome desktop, Safari desktop, iOS Safari, iOS in-app browsers (if shared via social apps), Android Chrome — verify login persists and refresh works on each.
9. **Polish**: loading states, empty states, error boundaries, framer-motion transitions.

---

## 7. Open Questions to Confirm Before Building

- Rich content format: Markdown vs HTML vs block-based editor — affects how the 2 inline images are positioned in content.
- Should "clicks" be tracked separately from "views" (e.g. click = card click on listing page, view = actual detail page load)? Confirmed structure above assumes yes.
- Single admin account, or multiple admin users with roles?
- Where will admin app + API be hosted, and will they share a parent domain in production (recommended, and directly affects the cookie/iOS strategy in §2.3)?
