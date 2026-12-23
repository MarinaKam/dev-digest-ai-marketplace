---
name: next-best-practices
description: Use when implementing or reviewing a Next.js App Router application. Check its installed version before applying routing, component boundaries or caching advice.
---

# Next.js App Router

Read the package version, next.config and repository instructions first. This is an original
summary of the official docs below; version-dependent options must match the installed release.

- **Files:** folders define route segments; page exposes a route, layout shares UI, loading provides
  a pending boundary, error handles failures and route defines an HTTP handler. Keep route groups
  and private folders distinct from URL segments. [File conventions](https://nextjs.org/docs/app/api-reference/file-conventions)
- **Server/client boundary:** keep data access and secrets server-side. Add `use client` at the
  smallest interactive boundary that needs state, events or browser APIs. Props crossing that
  boundary must be serializable; avoid pulling server dependencies into the client graph.
  [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- **Request APIs:** await params, searchParams, cookies(), headers() and draftMode() where required
  by the installed version. Do not copy old synchronous examples into modern App Router code.
  [Async migration](https://nextjs.org/docs/app/guides/upgrading/version-15)
- **Fetching:** fetch on the server when possible, start independent requests together, and put
  slow regions behind loading or Suspense boundaries. Check errors before rendering data.
  [Fetching data](https://nextjs.org/docs/app/getting-started/fetching-data)
- **Caching:** choose freshness deliberately; distinguish request deduplication from persistent
  caching. Check whether Cache Components is enabled before using `use cache`, cacheLife or cacheTag.
  Define invalidation after mutations and keep user-specific data outside shared caches.
  [Caching](https://nextjs.org/docs/app/getting-started/caching)
- **Errors:** represent expected failures as useful UI results. Use error boundaries for unexpected
  failures; error files are Client Components. Use not-found behavior for missing resources.
  [Error handling](https://nextjs.org/docs/app/getting-started/error-handling)
- **Metadata:** export static metadata or generateMetadata from server pages/layouts. Use metadata
  file conventions for icons and social images. [Metadata](https://nextjs.org/docs/app/getting-started/metadata-and-og-images)
- **Images and fonts:** use next/image with meaningful alt text, stable dimensions or fill plus sizes,
  and narrow remotePatterns. Use next/font for self-hosted optimized fonts and load only needed
  families/weights. [Images](https://nextjs.org/docs/app/getting-started/images),
  [Fonts](https://nextjs.org/docs/app/getting-started/fonts)

Verify affected navigation, loading, error and hydration behavior with the repository's own checks.
