# Baseline before v-2027

Measured on 28 December 2026 at commit `a233247`, on a local production build (`next build`, `next start`) with Next.js 16.3.0 and React 19.2.8.

## Build health

| Check | Result |
|---|---|
| `npm run build` | Pass |
| `npm run typecheck` | Pass |
| `npm run lint` | Fail: `next lint` no longer exists |
| `npx eslint src` | Fail: the `FlatCompat` config crashes before linting |

## Compressed JavaScript per page

"In the HTML" is the gzip size of the script tags the page sends. "Loaded" is what Chrome had downloaded about six seconds after opening the page, including prefetched routes.

| Page | In the HTML | Loaded |
|---|---|---|
| `/` | 344 KB | 549 KB |
| `/projects` | 219 KB | 549 KB |
| `/resume` | 220 KB | 549 KB |
| `/educations-certifications` | 219 KB | 549 KB |
| `/login` | 192 KB | 442 KB |

## Mobile Lighthouse

Median of three runs, default mobile settings (slow 4G, 4x CPU slowdown).

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS | Page weight |
|---|---|---|---|---|---|---|---|---|
| `/` | 53 | 96 | 100 | 100 | 6.7 s | 1107 ms | 0 | 2416 KB |
| `/projects` | 76 | 93 | 100 | 92 | 2.5 s | 975 ms | 0 | 950 KB |
| `/resume` | 84 | 89 | 77 | 92 | 2.9 s | 391 ms | 0.001 | 3398 KB |
