# AGENTS.md — Yurizaka v2 Development Specifications

> This document is a mandatory specification to be followed by AI Agents assisting in development.  
> All component creation, modification, and refactoring must be executed strictly in accordance with this document.

---

## 1. Tech Stack Overview

| Layer | Technology |
|---|---|
| Framework | Next.js 15 App Router |
| Language | TypeScript (Strict Mode) |
| Styling | Tailwind CSS v4 + Vanilla CSS (Used in combination) |
| UI Library | Mantine v8 (UI components only) |
| Icons | Tabler Icons (`@tabler/icons-react`) only — do not add other icon libraries |
| Database | Supabase (PostgreSQL) |
| String Management | Centralized in `src/lib/strings.ts` |

---

## 2. Component Naming Conventions

### 2.1 File Naming

| Type | Format | Example |
|---|---|---|
| **Page Components** | `PascalCase` + `Page` suffix | `WorklistPage`, `ExplorePage` |
| **Feature Components** | Feature Area + Noun (No suffix) | `WorklistBooks`, `WorklistToolbar`, `TypeTabs` |
| **Common UI Components** | Semantic noun, placed in `components/ui/` | `PageHero`, `EmptyState`, `ViewToggle` |
| **Dashboard Components** | `Dashboard` prefix | `DashboardShell`, `DashboardBlogManager` |
| **Loading/Route Utilities** | Descriptive function name | `RouteLoadingProvider`, `DashboardLoadingViewport` |
| **Server Components** | No suffix (default is server component) | `BookDetailPage`, `SystemPage` |
| **Client Components** | No `Client` suffix (`"use client"` directive is sufficient) | `WorklistBooks`, `BookRatingsSection` |

### 2.2 Component Directory Structure

```
src/
├── app/                        # Next.js App Router routing
│   ├── (main)/                 # Public frontend routes (explore/booklists = all public booklists)
│   ├── api/                    # API Routes
│   ├── auth/                   # OAuth callback
│   ├── booklist/               # Single shared booklist (/booklist/[token], standalone share page)
│   ├── dashboard/              # Admin dashboard
│   ├── login/                  # Login
│   └── settings/               # User settings
├── components/
│   ├── ui/                     # ← Pure UI, generic components without business logic
│   ├── books/                  # Book-related components
│   ├── dashboard/              # Admin dashboard components (books/, users/, votes/ = per-tab sub-components)
│   ├── bookmarks/              # My bookmarks / booklists (settings/bookmarks)
│   ├── home/                   # Homepage components (showcase/ = per-section feed)
│   ├── layout/                 # Navbar, Footer, SiteStats (footer counters), SystemPage
│   ├── posts/                  # Article/post-related components
│   ├── votes/                  # Vote campaigns (card, ballot form, results, notes)
│   ├── utils/                  # Routing/loading utility components
│   └── providers/              # Context Providers
├── hooks/                      # Shared React hooks (e.g. useQueuedFetch)
├── lib/
│   ├── strings.ts              # ← All UI strings must be centralized here
│   ├── utils.ts                # ← Pure helper functions (formatDate, timeAgo, etc.)
│   └── repositories/           # Data access layer (repositories)
├── server/                     # Server-only helpers (requireAuth, requireAdmin, permission checks)
├── styles/
│   ├── globals.css             # Site-wide base styles and @theme design tokens
│   ├── markdown.module.css     # Markdown rendering styles (CSS Module)
│   └── admonition.module.css   # Admonition block styles (CSS Module)
└── types/                      # Global TypeScript types
```

### 2.3 URL Structure

- **Browsing lists live under their navbar section** so the navbar highlights the right item: `/explore/booklists`.
- **Single shareable items stay at the root with short URLs**, independent of the section they are reached from: `/books/[isbn]`, `/posts/[slug]`, `/booklist/[token]`, `/votes/[id]`.
- When moving a public page, add a permanent redirect for the old URL in `next.config.ts` `redirects()` and update `sitemap.ts` and the page's `buildMetadata` `path`.

---

## 3. CSS Styling Rules

### 3.1 Theme Design Tokens

The **brand color scheme** of this project is "Pink-Brown":

| Token | Value | Purpose |
|---|---|---|
| Page Background | `#fff6fb` / `bg-gradient-to-b from-[#fff6fb] to-white` | Background for all public pages |
| Border Color | `#f3d5e4` | Border for cards, dividers, and input fields |
| Main Text | `#2d1c26` | Titles and primary text |
| Secondary Text | `#6b5462` | Descriptive text and metadata info |
| Muted Text | `#a48a99` | Placeholders, timestamps, and helper descriptions |
| Ultra-light Divider | `#f9eef4` | Table row dividers |
| Accent Pink | `#f472b6` / `#db2777` | Hover states and interactive elements |
| Primary Button Pink | `#ec4899` | Active tabs and selected pagination elements |

> ⚠️ Do not use pure colors (pure red, blue, green, etc.) that do not align with the brand.

### 3.2 CSS Usage Guidelines

| Context | Usage | Example |
|---|---|---|
| **Spacing & Layout** | Tailwind utility classes | `flex gap-4 rounded-2xl border border-[#f3d5e4]` |
| **Mantine Overrides** | Centralized in feature `.css` files (e.g. `worklist.css`) | `.mantine-Table-th { color: #6b5462 !important; }` |
| **Markdown Content** | CSS Modules (`markdown.module.css`) | `styles.markdown` class |
| **Global Animations / Fonts** | `globals.css` | `@keyframes petalFall`, `@font-face` |
| **Complex Component Styling** | `.css` files in the component directory | `worklist.css` located in the `worklist/` directory |

> ✅ **Prefer Tailwind classes.** Only write custom CSS when Tailwind cannot override internal styles (e.g., Mantine internal classes) or for custom keyframe animations.

### 3.3 Card/Container Standard Styling

All card containers should follow this base styling, extending as needed:

```
rounded-2xl border border-[#f3d5e4] bg-white shadow-sm
hover:shadow-md hover:border-pink-300 transition duration-200
```

### 3.3.1 Design System (Buttons, Chips, Inputs)

The reference style is the header of the "My Bookmarks" page (white button with a pink border + pill count chip). **Never hand-write button / chip / input classes** — use the primitives in `components/ui/`:

| Need | Use | Notes |
|---|---|---|
| Text button / link | `<Button variant size icon loading href>` | variants: `secondary` (default) / `primary` / `danger` / `ghost`; sizes `xs` (default) / `sm` / `md`; `href` renders a Next `Link`; `loading` disables automatically |
| Round icon-only button | `<IconButton label tone size>` | `label` is required (aria-label + title); tones `secondary` / `danger` / `active` / `ghost` |
| Count / status tag | `<Chip tone size>` | pill; tones `pink` / `neutral` / `success` / `danger` |
| Toggleable filter / tab | `<ToggleChip active>` | pill; exposes `aria-pressed` |
| Segmented switch (list/grid…) | `segmentedGroupClass` + `segmentedItemClass(active)` | see `ViewToggle` |
| Native input / textarea / select | `inputClass({ size, icon, className })` | `icon: "left" \| "both"` sets icon padding |
| Hand-made dropdown menu | `menuPanelClass` + `menuItemClass(tone)` | |
| Mantine components | use as-is | the theme (`MantineWrapper`) already applies the radius rules below |

**Radius rules** (nested: outer containers are rounder than what they contain):

| Element | Radius |
|---|---|
| Cards, sections, modals | 16px `rounded-2xl` |
| Buttons, inputs, selects, dropdown menus | 12px `rounded-xl` (Mantine controls default to the same) |
| Chips, badges, counts, avatars | pill `rounded-full` (Mantine `Badge` defaults to pill) |
| Small elements inside cards (checkbox, thumbnails) | 8px `rounded-lg` |

When overriding a utility that the primitive already sets (e.g. width, padding), use Tailwind v4's trailing important modifier: `className="w-48!"`.

### 3.4 Page Hero Styling

All hero sections must use the unified, simplified styling. The standard `PageHero` component provides a clean layout without background blur orbs or heavy borders.

> ⚠️ **Do not** manually paste custom hero structures on individual pages. Use the `<PageHero>` component to ensure consistency.

### 3.5 Prohibited Actions

- ❌ Do not use inline `style={{ color: '...' }}` for static colors (unless it is a dynamic calculated value).
- ❌ Do not add feature-specific styles directly to `globals.css`.
- ❌ Do not use random color codes outside `tailwind.config.js`; prioritize Brand Design Tokens.
- ❌ Do not duplicate book cover SVG placeholders; use `<BookCoverPlaceholder>`.

---

## 4. String Management Rules

### 4.1 All UI text must be centralized in `src/lib/strings.ts`

**Hardcoded Chinese string literals in components are strictly prohibited.**

```tsx
// ❌ Incorrect
<p>沒有符合搜尋條件的書籍。</p>

// ✅ Correct
import { worklist as wlStr } from "@/lib/strings";
<p>{wlStr.noResults}</p>
```

### 4.2 Export Naming Conventions

Each `export const` represents a functional block, named in lowercase English:

| Export Name | Target Module / Function |
|---|---|
| `site` | Global site name |
| `nav` | Navigation bar |
| `footer` | Page footer |
| `auth` | Login/Logout |
| `settings` | User settings |
| `bookmarks` | My Bookmarks/Booklists |
| `worklist` | Worklist page |
| `sharedBooklist` | Public shared booklist page (legacy name, consider renaming to `booklist` later) |
| `dashboard` | Admin dashboard |
| `books` | Book details and ratings/comments |
| `posts` | Article/Blog posts |
| `systemPage` | System pages (privacy policy, terms of service, about page) |
| `notFound` | 404 page |
| `votes` | Vote campaigns (explore section, `/votes/[id]` page, vote API messages) |
| `common` | General button labels and common prompt messages |
| `homeFeed` | Homepage feed sections |
| `apiErrors` | Messages returned by API routes (`import { apiErrors as apiStr }`) |
| `apiFallbacks` | Fallback display values inside API responses (`apiFb`) |

### 4.3 Import Alias Convention

```tsx
import { worklist as wlStr } from "@/lib/strings";
import { dashboard as dashStr } from "@/lib/strings";
import { books as bookStr } from "@/lib/strings";
import { sharedBooklist as sbStr } from "@/lib/strings";
```

---

## 5. TypeScript Rules

### 5.1 Type Declaration Locations

| Scope | Placement |
|---|---|
| Global cross-module types | `src/types/` directory |
| Feature-specific types | `types.ts` in the respective feature directory |
| Component-scoped interfaces | Declared locally within the component file |

### 5.2 Prohibited Actions

- ❌ Do not use `any` (unless explicitly justified with an `// eslint-disable` comment).
- ❌ Do not omit function return types (unless they can be clearly and unambiguously inferred by TypeScript).
- ❌ Use `interface` instead of `type` for component Props (when inheritance is involved).

---

## 6. Reusable Components List (`components/ui/`)

Before building a new page or feature, **always check if the following reusable components are available**:

| Component | Props Summary | Inline pattern to replace |
|---|---|---|
| `PageHero` | `title`, `description`, `maxWidth?`, `children?` | Clean hero section header |
| `EmptyState` | `message`, `icon?` | Dashed border empty state prompt box |
| `BookCoverPlaceholder` | `size?: "xs"\|"sm"\|"md"\|"lg"`, `bordered?`, `label?` | The only allowed "no cover" display (book icon + 無封面) |
| `ViewToggle` | `value: "grid"\|"list"`, `onChange` | Grid/List view toggle buttons |
| `SectionHeading` | `children`, `rightSlot?` | H2 section header with a pink accent line |
| `Button` | `variant?`, `size?`, `icon?`, `loading?`, `href?` | Every text button / button-like link |
| `IconButton` | `label`, `tone?`, `size?`, `loading?` | Round icon-only buttons |
| `Chip` / `ToggleChip` | `tone?` / `active` | Pill tags, counts and toggle filters |
| `RunningLoader` | `size?` | The 跑跑跑 loading animation |
| `Paginator` | `page`, `total`, `pageSize`, `onPageChange`, `onPageSizeChange?`, `pageSizeOptions?` | The only allowed pagination, always one row — range text on the left, page numbers + per-page select on the right; it measures its container and condenses page numbers (`‹ 1 … 4 5 6 … 42 ›` → `‹ 1 … 5 … 42 ›` → `1 … 5 … 42`) instead of wrapping; on phones the per-page select moves up beside the range text and the page numbers take their own row so the previous / next arrows are always kept (the page number is synced to the URL as `?page=` via `useUrlPagination`; page size is never put in the URL — keep it in state / sessionStorage). Never use Mantine `Pagination` directly |

---

## 7. Utility Library `src/lib/utils.ts`

The following pure functions must be imported from `lib/utils.ts`, **do not redefine them locally in components**:

```tsx
import { formatDate, timeAgo } from "@/lib/utils";
```

| Function | Description |
|---|---|
| `formatDate(value: string \| null)` | Formats date strings to `zh-TW` localized date format |
| `timeAgo(dateStr: string)` | Converts timestamp to relative time description (e.g. "X minutes ago") |
| `formatDateTime(value)` | `yyyy-MM-dd HH:mm` fixed to Taiwan time, identical on the server (UTC) and in the browser — use for event start / end times |

---

## 8. Server vs. Client Component Rules

- **Default to Server Components**. Only add the `"use client"` directive when:
  - Using hooks such as `useState`, `useEffect`, or `useRef`.
  - Handling DOM events (`onClick`, `onChange`, etc.).
  - Using client-side APIs (`localStorage`, `window`, etc.).
- **Prioritize data fetching in Server Components**, then pass it to Client Components as props.
- You can call `getSupabaseAdmin()` directly inside Server Components to query the database.
- **Never `fetch()` the site's own `/api/...` routes from a Server Component.** It goes out over the internet, starts a second server function and depends on `NEXT_PUBLIC_SITE_URL`. Put the query in a repository function and call it from both the page and the API route (see `exploreRepository`, `sharedBooklistRepository`).
- **Performance (mobile LCP)**: server functions run in `sin1` (`vercel.json`), next to the Supabase database in Singapore — keep them in the same region. Fonts are loaded with `next/font` (never `@import` Google Fonts in CSS). The footer handwriting font is a subset (`public/fonts/chenyu-footer.woff2`); regenerate it when the footer text changes (`assets/fonts/README.md`). Give the page's largest image `fetchPriority="high"` and lazy-load images below the fold.

---

## 9. Git / Commit Guidelines

- Commit message format: `<type>: <description>`
- Choices for `<type>`: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`
- Examples: `refactor: extract EmptyState common component`, `fix: resolve flashing loading state in worklist`

---

## 10. Prohibited Operations List

| Prohibited Action | Reason |
|---|---|
| Using hardcoded Chinese string literals inside components | All strings must be centralized in `strings.ts` |
| Duplicating SVG icons/structures in different components | Extract them as common components under `components/ui/` |
| Adding feature-specific styles directly to `globals.css` | Place styles in a dedicated `.css` file inside the feature directory |
| Defining `formatDate` helper in multiple files | Import it from the centralized `lib/utils.ts` helper |
| Placing new components directly under the `components/` root | Organize them into subdirectories (e.g. `ui/`, `books/`, etc.) |
| Naming Client Components with a `Client` suffix | The Next.js `"use client"` directive is sufficient for identification |

---

## 11. Audit Log Specifications for Administrative Actions (CUD)

- **Mandatory CUD logging**: Any administrative action involving CUD (Create, Update, Delete) operations **must** call `writeAuditLog` to write to the audit log.
- **Rollback support**: When writing logs, you must precisely record `before_data` (complete state before the action) and `after_data` (complete state after the action) to ensure the rollback feature functions correctly.
- **Unified interface**: All audit log write and rollback logic must be centralized in `src/lib/auditLogger.ts`.

---

## 12. Asynchronous Operations and Loading Status Rules

- **Mandatory loading animations for API calls**: All API requests initiated on the client side (such as data fetching, form submissions, CUD operations, bookmark toggles, etc.) **must** display a loading indicator (e.g., Mantine's `Loader`, button loading state, or spinner) to ensure a high-quality user experience.
- **Prevent duplicate submissions**: Buttons or click targets must be disabled (`disabled`) while an API call is in progress to prevent users from submitting multiple concurrent requests.

---

## 12.1 Dialogs and Pop-ups (No Native Browser Dialogs)

- **Never use `window.alert()`, `window.confirm()` or `window.prompt()`** in new or modified code. Native dialogs look different on every browser, block the page, cannot be styled, and cannot show a loading state.
- **Use the unified pop-up window** instead (Mantine `Modal` with `centered` and `classNames={{ title: "font-bold! text-brand-text!" }}`, see `VoteResultsView` / `SeriesTab`):
  - Confirmations (delete, discard, irreversible actions): `components/ui/ConfirmModal` (`danger` for destructive actions; `loading` keeps the window locked while the request runs).
  - Text input (rename, short forms): a `Modal` containing a `<form>` with the input, a cancel `Button` and a primary submit `Button` (`loading` while saving, Enter submits, input has `data-autofocus`).
- **Show errors inside the pop-up** (input `error` prop or a `role="alert"` line) and keep it open so the user can correct and retry; for non-modal actions show the error inline next to the control. Do not fall back to `alert()`.
- Existing `alert` / `confirm` / `prompt` calls should be migrated to the pop-up when the surrounding code is touched.

---

## 13. Splitting Large Components

- Keep components under ~300 lines. When a page/manager grows larger, move data + API calls into a `useXxx` hook and split UI into sub-components inside a feature folder (see `components/bookmarks/`, `components/dashboard/books/`).
- Pages with multiple independently-loaded sections (e.g. the homepage) should let each section request its own data through a shared `createRequestQueue()` + `useQueuedFetch`, so requests run sequentially instead of all at once.

## 14. RWD (Responsive Web Design) Rules

- **Mobile-First Consideration**: All new components and pages must be fully responsive and optimized for mobile screens.
- **Table Constraints**: Data tables (such as Mantine `<Table>`) must not compress and break the layout on small screens. Always wrap them in a horizontal scroll container (e.g., `<div className="relative overflow-x-auto">`) and set a minimum width (e.g., `style={{ minWidth: 800 }}`) on the table itself to maintain readability.
- **Flex/Grid Wrapping**: Use responsive Tailwind classes (e.g., `flex-col sm:flex-row` or `grid-cols-1 sm:grid-cols-2`) for forms, toolbars, and card layouts to ensure UI elements stack cleanly on narrow viewports.

## 15. Testing & CI

- **Framework**: Vitest + Testing Library. Run `pnpm test` (once), `pnpm test:watch`, `pnpm test:coverage`.
- **Location**: colocate tests as `*.test.ts(x)` next to the source file. Tests that need the DOM start with `// @vitest-environment jsdom`.
- **Supabase**: never hit a real database in tests. Mock `@/lib/supabaseAdmin` with `createSupabaseMock()` from `test/supabaseMock.ts`; mock `@/server/requireAuth` for API route permission tests.
- **What must be tested**: pure helpers in `lib/`, repositories (query building + mapping), API route validation and permissions, and hooks with non-trivial state.
- **CI** (`.github/workflows/ci.yml`) runs `typecheck → lint → test → build` on every push to `main` and every PR. Keep ESLint at **0 errors**; Vitest does not typecheck, so `pnpm typecheck` must pass too.
- **Git hooks** (Husky, installed automatically by `pnpm install`):
  - `pre-commit` → lint-staged: `eslint --fix` on staged files + `vitest related` for staged `src/` files
  - `commit-msg` → `scripts/check-commit-msg.mjs` enforces `<type>(scope?): <description>` (see §9; also allows `test`, `ci`, `perf`, `build`, `revert`)
  - `pre-push` → `pnpm typecheck && pnpm test`
  - Do not bypass hooks with `--no-verify` unless explicitly asked.

## 16. SEO

All helpers live in `src/lib/seo.ts`.

- **Every public page** sets metadata with `buildMetadata({ title, description, path, images?, type?, noIndex? })`. It generates canonical, Open Graph, Twitter card and robots together. Never set `alternates.canonical` in a layout — it would be inherited by every child page.
- **Titles** must not contain the site name; the root `title.template` appends `| 百合坂`.
- **Descriptions** from Markdown / HTML go through `plainTextExcerpt()`. Never derive a description from content that is hidden (e.g. password-protected posts).
- **noindex**: dashboard, settings, login and search-result pages (`?q=`) use `NO_INDEX` / `{ index: false, follow: true }`.
- **Structured data**: render with `<JsonLd data={...} />` (`components/seo/JsonLd`), which escapes `</script>`. Never use `JSON.stringify` inside `dangerouslySetInnerHTML` directly. Builders: `siteJsonLd`, `breadcrumbJsonLd`, `articleJsonLd`.
- **Sitemap** (`app/sitemap.ts`) queries the database via `sitemapRepository`; add new public content types there. Supabase returns at most 1000 rows per query, so tables that can grow past that must be read page by page with `.range()` (see `listBookEntries`).
- **Book URLs**: always build links with `bookPath(book)` from `src/lib/bookUrl.ts` (valid ISBN, otherwise the first 8 characters of the id in upper case). Never concatenate `/books/${book.isbn}` by hand. The book page permanently redirects any other spelling to this URL, so each book has exactly one indexable URL.
- Default share image: `app/opengraph-image.tsx` (1200×630).

## 17. Vote Campaigns

Pure helpers live in `src/lib/voteConfig.ts`, data access in `src/lib/repositories/voteRepository.ts`.

- **Tables**: `vote_settings` (campaign) → `votes` (one ballot per user per campaign) → `vote_items` (one row per chosen book; `item` = `books.id`, `note` = optional comment).
- **Settings** are stored in `vote_settings.config` as comma-separated `key=value` (`type=vote, voteLimit=3, public=false, bookTypes=<type id>|<type id>`); `description` is plain display text. Always read with `parseVoteSetting(row)` and write with `buildVoteConfig()` — never parse or build the string by hand. Rows with an empty `config` are legacy rows whose settings sit in `description`; `parseVoteSetting` handles both.
- **URLs**: build links with `voteHref(id)` (first 8 characters of the id, upper-case). `getVoteCampaign()` accepts the short id or the full id.
- **Visibility**: `getVoteCampaign()` / `listVoteCampaigns()` hide non-public campaigns by default. Pass `includeHidden = true` only after confirming the viewer is an admin.
- **Results and notes are public only after the campaign has ended.** Do not load `getVoteResults()` or send notes to the client while a campaign is open or upcoming.
- **Voting rules are enforced on the server** (`POST /api/votes/[id]`): login, not suspended, campaign open, vote limit, note length, books exist, books belong to the allowed types, one ballot per user. The ballot form only mirrors these rules.
- **Admin routes** use `requireAdmin()` (`src/server/requireAdmin.ts`), which returns either `{ user }` or the 401 / 403 `{ response }` to send back.
- **Deleting a campaign** also deletes its ballots. The deleted ballots are stored in the audit log under `VOTE_BALLOTS_KEY` so that rolling back the log entry restores them; keep that key out of anything written back to `vote_settings`.

## 18. Site Statistics (Footer)

Constants live in `src/lib/siteStats.ts`, data access in `src/lib/repositories/siteViewRepository.ts`, UI in `components/layout/SiteStats.tsx`.

- **Site views** = `SITE_VIEWS_BASE` + rows in `views` whose `article_id` is null. Rows with an `article_id` are per-article views and must not be counted.
- A visit is recorded through `POST /api/site-views`. The same browser is counted once per 24 hours using the httpOnly `VISIT_COOKIE`; bots (`isBotUserAgent`) are never counted. Do not store IP addresses or user ids for visits.
- **Online count** uses Supabase Realtime Presence on the `ONLINE_CHANNEL` channel from the browser client (`lib/supabaseClient`). It writes nothing to the database and must fail silently — hide the number when the channel cannot connect.


## 19. User-Supplied Search Terms and Filters

Search text arrives from URLs and API parameters and must be treated as hostile. Helpers live in `src/lib/searchTerm.ts`.

- **Never interpolate raw input into a PostgREST filter string** (`.or(\`name.ilike.%${q}%\`)`, `.ilike()`, `.like()`). A comma or parenthesis in the value adds extra filter conditions, which lets a visitor probe other columns (for example `share_token`) and bypass the intended search. Build the string with `buildIlikeOr(columns, rawInput)`; column names must be hard-coded literals.
- `normalizeSearchTerm()` for display and titles (non-strings become `""`, invisible/bidi characters are removed, whitespace is collapsed, length is capped at 100). `toFilterValue()` additionally removes `, ( ) " \ % _ *` (filter syntax and ilike wildcards).
- Identifiers that are matched with `ilike`/`like` (for example the 8-character `share_token` prefix) must be validated first (`isShareSlug`); otherwise `%` or `_` in the URL matches arbitrary rows.
- Column names for `.order()` must come from an allowlist, never from a query parameter.
- Render search text only as React text. Never put it in `dangerouslySetInnerHTML`, an `href` or a `style`.

## 20. Google Analytics

Helpers live in `src/lib/analytics.ts`, the component in `components/analytics/GoogleAnalytics.tsx` (mounted once in the root layout).

- The measurement id comes from `NEXT_PUBLIC_GTAG_ID`. Nothing is loaded when it is missing, malformed, or when `NODE_ENV` is not `production` (`resolveMeasurementId`), so local development never pollutes real traffic.
- Page views are sent by us on every route change (`send_page_view: false`), because Next.js navigations do not reload the page. Do not add a second `config` call or another gtag script.
- Dashboard, settings, login/auth and API paths are never tracked (`shouldTrackPath`). Add new private areas to `UNTRACKED_PREFIXES`.
- `page_location` only contains the origin, the path and campaign parameters (`utm_*`, `gclid`); every other query parameter and the `#` fragment is dropped (`buildPageLocation`, `pickCampaignQuery`). Do not send `window.location.href` or the raw query string.
- On-site searches (`?q=`) are sent as a separate `view_search_results` event with `search_term`. Terms go through `sanitizeSearchTermForAnalytics` (built on §19), which drops anything that looks like an email, phone/ID number or token (Google forbids personal data in Analytics).
- gtag only understands `arguments` objects in `dataLayer`; keep `gtag` a plain `function` that pushes `arguments`.
- Never send user identifiers (user id, email) or personal data as event parameters.

## 21. Quiz Subdomain (quiz.yurizaka.com)

The "guess the work" quiz is the same Next.js project served on a subdomain. Setup steps: `docs/QUIZ_SUBDOMAIN.md`.

- **Routing**: the page lives at `app/quiz/` (outside `(main)`, so no navbar/footer; it keeps `AgeVerificationOverlay`). `src/middleware.ts` applies `resolveQuizRouting` (`lib/quizHost.ts`, pure and unit-tested): on `quiz.*` hosts `/` is rewritten to `/quiz`, and everything except `/quiz`, `/api/quiz/*` and `/opengraph-image` redirects to the main site; on the production main host `/quiz` redirects (308) to `QUIZ_URL`. Local dev and preview deployments are not redirected, so `/quiz` can be opened directly (or via `quiz.localhost:3000`).
- **Canonical**: the quiz page sets `path: QUIZ_URL` in `buildMetadata`. It is not listed in the main `sitemap.ts` (different origin).
- **Engine** (`lib/quiz/`, pure functions): `questions.ts` generates questions from book data (publisher, **tags with their own `tags.question` wording**, author with ≥ 2 books, original first-publication year, series). Do **not** add questions about the site's book type/category or the Taiwan publish date: players think about the work, not our internal classification, and rarely remember the Taiwan date; `engine.ts` scores books from the answers (soft down-weighting, never hard elimination), picks the question that splits the remaining weight closest to half, and guesses when confident. Add a new question kind in `types.ts` → `questions.ts` (match + text) → `strings.ts` (`quiz.questions`).
- **Not applicable ≠ no**: `questionMatches` returns `null` when a question does not apply to a book (a book with no tags yet for tag questions; a Taiwanese original with no `original_publish_date` for the original-year question). `null` never changes a book's score and is ignored when balancing a question. Never turn missing data into `false`.
- **Question mix**: time-related questions are capped (`MAX_YEAR_QUESTIONS`, currently 2) and a repeated kind is down-weighted (`REPEAT_KIND_PENALTY`), otherwise the engine only asks "published after 20XX?". Publisher/author questions that only anime match use "platform" / "agent" wording (`中文代理動畫` stores the viewing platform in `publisher` and the agent in `author`).
- **Data**: tags live in `tags` / `book_tags` (`tags.category`, `tags.question`; a tag without `question` is not used by the quiz) and the source of truth for names and wording is `docs/TAG_VOCABULARY.md`. `books.original_publish_date` is the original first-publication date (Taiwan date stays in `publish_date`).
- **API**: `POST /api/quiz/next` is stateless. The client sends all answers so far (`{ answers, rejectedBookIds }`, validated by `parseQuizRequest`) and gets the next question, a guess, or give-up. The book list is read through `quizRepository` and cached in memory for 60 seconds.
- Strings live in `strings.ts` (`quiz`). Tags are optional: with no tag data no tag question is generated.
