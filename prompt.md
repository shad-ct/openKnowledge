# Add Production-Grade Infinite Scroll to Knowledge Library

The existing Knowledge Library application is already implemented with:

* Next.js
* TypeScript
* SQLite
* Prisma
* OpenAlex integration
* local database caching
* dynamic search
* weighted random discovery
* Gemini lazy summaries
* work pages
* author pages
* user library
* reviews
* dark premium UI

The application currently has working search and discovery functionality.

Now implement a **production-quality infinite scrolling system** across the appropriate discovery interfaces.

Do not rebuild the existing application.

Inspect the existing codebase first and integrate into the current architecture.

---

# 1. Primary Goal

Replace finite result pagination with a seamless infinite browsing experience.

When the user reaches the bottom of a result list:

```text
Current results
      ↓
near bottom
      ↓
automatically fetch next page
      ↓
append results
      ↓
continue scrolling
      ↓
fetch next page
      ↓
...
```

There should be no traditional:

```text
1 2 3 4 5 Next
```

pagination UI for discovery/search.

The experience should feel similar to:

* Letterboxd
* IMDb
* Spotify
* Reddit
* modern content feeds

---

# 2. IMPORTANT: Use Cursor Pagination

Do NOT implement infinite scroll using:

```text
?page=2
?page=3
?page=4
```

combined with large SQL:

```text
OFFSET 100
OFFSET 200
OFFSET 300
```

Use **cursor/keyset pagination** wherever possible.

The API should return:

```json
{
  "items": [],
  "nextCursor": "...",
  "hasMore": true
}
```

The client sends:

```text
?cursor=...
```

for the next request.

---

# 3. Search API

Modify the existing:

```text
src/app/api/search/route.ts
```

to support cursor-based pagination.

Current search behavior must remain intact:

```text
local SQLite search
        ↓
OpenAlex fallback/background discovery
        ↓
normalize
        ↓
deduplicate
        ↓
cache
```

Add:

```text
limit
cursor
```

parameters.

Example:

```text
GET /api/search?q=physics&limit=20
```

Response:

```json
{
  "items": [
    {}
  ],
  "nextCursor": "abc123",
  "hasMore": true
}
```

Next request:

```text
GET /api/search?q=physics&limit=20&cursor=abc123
```

---

# 4. Cursor Design

The cursor must encode enough information to continue from the exact previous position.

Prefer an opaque cursor.

Do not expose raw database implementation details to the client.

For example:

```text
eyJpZCI6IjEyMyIsImNyZWF0ZWRBdCI6Ij...”
```

The frontend should treat the cursor as an opaque string.

Never make the frontend construct cursors manually.

---

# 5. Stable Ordering

Infinite scrolling requires deterministic ordering.

The search API must use a stable ordering.

For example:

```text
relevance DESC
id ASC
```

or:

```text
createdAt DESC
id ASC
```

depending on the query.

Always include a unique tie-breaker such as:

```text
id
```

to prevent:

* duplicates
* skipped records
* records moving between pages

during subsequent requests.

---

# 6. Search Result Structure

Keep the existing result structure.

Do not break current consumers.

A result should continue to include things such as:

```json
{
  "id": "...",
  "title": "...",
  "authors": [],
  "type": "PAPER",
  "year": 2024,
  "categories": [],
  "topics": [],
  "summary": "...",
  "openAccess": true,
  "coverUrl": "..."
}
```

Only extend the response with:

```json
{
  "nextCursor": "...",
  "hasMore": true
}
```

---

# 7. OpenAlex Pagination

The local database and OpenAlex need to work together.

Do NOT simply fetch hundreds of OpenAlex results into memory.

Use OpenAlex pagination appropriately.

Where possible:

```text
Local DB
   ↓
return local page
   ↓
if local results insufficient
   ↓
query OpenAlex
   ↓
normalize
   ↓
deduplicate
   ↓
persist
   ↓
return combined results
```

OpenAlex results must be deduplicated against:

* local IDs
* DOI
* OpenAlex ID
* normalized title + author

---

# 8. Important OpenAlex Behavior

The application should NOT make infinite-scroll requests result in an OpenAlex API call every time.

For example:

```text
User scroll
 ↓
Local DB has results
 ↓
Return them
```

Only query OpenAlex when necessary.

Use caching.

Avoid repeatedly requesting the same OpenAlex page.

Store enough metadata to continue ingestion.

---

# 9. Client Infinite Scroll

Modify:

```text
src/components/HomeSearchManager.tsx
```

and any other relevant discovery/search client components.

Use the browser's:

```text
IntersectionObserver
```

rather than listening continuously to:

```text
window.scroll
```

Create a sentinel element:

```tsx
<div ref={loadMoreRef} />
```

When it enters the viewport:

```text
if hasMore && !loading:
    fetchNextPage()
```

---

# 10. IntersectionObserver Configuration

Use a generous `rootMargin`.

For example:

```text
rootMargin: "800px"
```

This means the next batch begins loading before the user actually reaches the bottom.

The user should not see:

```text
scroll
↓
stop
↓
loading
↓
wait
```

Instead:

```text
scroll
↓
next batch already loading
↓
results appear naturally
```

---

# 11. Prevent Duplicate Requests

The client must prevent:

```text
load page 2
load page 2
load page 2
```

from happening simultaneously.

Track:

```text
isLoading
nextCursor
hasMore
```

Before requesting:

```text
if isLoading
    return

if !hasMore
    return

if !nextCursor && alreadyInitialized
    return
```

Use a request lock or equivalent mechanism.

---

# 12. Append Results

Do NOT replace the current list.

Correct:

```text
Page 1:

A
B
C
D

↓

Page 2:

A
B
C
D
E
F
G
H
```

Incorrect:

```text
Page 2:

E
F
G
H
```

Use functional state updates where necessary to avoid stale state.

---

# 13. Deduplicate Client Results

Even though the server deduplicates, the client should also protect itself.

When appending:

```text
existing IDs
+
new IDs
```

remove duplicates.

Use the database/application work ID as the primary deduplication key.

Example:

```text
Map<work.id, work>
```

rather than repeatedly using array filtering.

---

# 14. Loading UI

Create an elegant loading state.

Do not show a giant spinner.

Use skeleton cards matching the actual work cards.

Example:

```text
┌───────────────────────┐
│ ████████████████████  │
│ ██████████            │
│                       │
│ █████████████         │
│ ██████                │
└───────────────────────┘
```

Display 3–6 skeleton cards depending on layout.

---

# 15. End-of-Results State

When:

```text
hasMore === false
```

display a subtle end state.

Example:

```text
────────────────────────

You've reached the end.

But there's always more to discover.

[ Surprise Me ]

────────────────────────
```

Do not show this while another request is pending.

---

# 16. Search Reset Behavior

When the user changes the search query:

```text
physics
```

to:

```text
quantum mechanics
```

reset:

```text
items = []
nextCursor = null
hasMore = true
```

and start from the first page.

Same applies to changing filters.

---

# 17. Filter Changes

For:

```text
All
Papers
Books
```

and future filters:

```text
Category
Topic
Year
Open Access
Author
```

changing a filter must reset pagination.

Example:

```text
All:
A B C D

Papers:
E F G H
```

Do not append results from incompatible filters.

---

# 18. Debounced Search

Do not query the backend on every keystroke.

Implement a small debounce for autocomplete/search.

Recommended:

```text
250–400ms
```

Example:

```text
q
qu
qua
quan
quant
```

should not create five immediate API requests.

Instead wait briefly until typing pauses.

---

# 19. Abort Stale Requests

When the user changes the query while a previous request is still running, abort the previous request.

Use:

```text
AbortController
```

Example:

```text
User searches:

physics
    ↓
request starts

User immediately changes to:

biology
    ↓
abort physics request
    ↓
request biology
```

Never allow an old search request to overwrite the newer query.

---

# 20. Browser Navigation

Infinite scroll should work with browser navigation.

When possible, preserve:

* search query
* filters
* sort order

in the URL.

Example:

```text
/search?q=quantum+computing&type=paper
```

Do not rely entirely on React state.

Refreshing the page should reproduce the same search.

---

# 21. Search Page

If a dedicated search page exists, apply infinite scroll there too.

Structure:

```text
SEARCH

[ quantum computing................ ]

Filters

────────────────────────────────

248,392 results

[Card]
[Card]
[Card]
[Card]

      ↓

[loading skeletons]

      ↓

[Card]
[Card]
[Card]
[Card]
```

---

# 22. Homepage Discovery Sections

Do NOT automatically make every horizontal section infinite.

For curated sections such as:

```text
Trending
Classics
Hidden Gems
```

keep a finite initial selection.

Infinite scroll should primarily apply to:

* search results
* discovery feeds
* topic pages
* category pages
* author bibliographies
* library lists
* reading history

---

# 23. Topic Pages

Example:

```text
/topics/physics
```

should support:

```text
Physics

Featured works

All Physics Works

[Card]
[Card]
[Card]
[Card]
...
```

Scrolling should automatically fetch more.

API:

```text
GET /api/topics/:id/works?cursor=...
```

---

# 24. Category Pages

Example:

```text
/categories/computer-science
```

should support cursor pagination.

API:

```text
GET /api/categories/:id/works?cursor=...
```

---

# 25. Author Bibliography

The existing author route:

```text
src/app/api/authors/[id]/route.ts
```

should support pagination for large bibliographies.

Example:

```text
Thomas Kuhn

Works

[Work]
[Work]
[Work]
...

↓
load more
```

API:

```text
GET /api/authors/:id/works?cursor=...
```

Do not attempt to load an author's entire bibliography into one request.

---

# 26. User Library

The existing:

```text
src/app/library/page.tsx
```

and:

```text
src/components/LibraryClient.tsx
```

should also support infinite scrolling if the user has a large library.

Example:

```text
My Library

[Work]
[Work]
[Work]
[Work]

↓
automatically load more
```

API should use cursor pagination.

---

# 27. Reading History

If reading history becomes large, use the same pagination system.

Do not load thousands of historical records on page initialization.

---

# 28. Generic Infinite Query Hook

Do not duplicate infinite-scroll logic in every component.

Create a reusable hook.

Example:

```text
src/hooks/useInfiniteWorks.ts
```

The hook should handle:

```text
items
nextCursor
hasMore
loading
error
loadMore
reset
```

Conceptually:

```ts
const {
  items,
  loading,
  error,
  hasMore,
  loadMore,
  reset
} = useInfiniteWorks(...)
```

The exact implementation should match the existing project's architecture.

---

# 29. Generic API Contract

Standardize paginated endpoints.

Every infinite-scroll endpoint should return:

```json
{
  "items": [],
  "nextCursor": "opaque-cursor",
  "hasMore": true
}
```

If there are no more results:

```json
{
  "items": [],
  "nextCursor": null,
  "hasMore": false
}
```

Use the same response shape throughout the application.

---

# 30. Error Recovery

If loading the next page fails:

Do not destroy already loaded content.

Show:

```text
Couldn't load more works.

[ Try Again ]
```

The retry button should retry the same cursor.

Do not restart the entire search.

---

# 31. Offline / Cached Results

If the local database has cached results:

```text
show cached results immediately
```

Then optionally fetch additional external data in the background.

Do not make the user wait for OpenAlex just to see existing local results.

---

# 32. Performance

The infinite-scroll implementation must remain smooth with hundreds of loaded cards.

Avoid unnecessary React re-renders.

Use:

```text
React.memo
```

where appropriate.

Use stable keys:

```tsx
key={work.id}
```

Never:

```tsx
key={index}
```

---

# 33. Very Large Lists

Initially, standard rendering is acceptable.

If testing shows hundreds/thousands of DOM nodes causing performance problems, introduce virtualization.

Possible library:

```text
@tanstack/react-virtual
```

Do not add virtualization unnecessarily if the existing UI performs well.

---

# 34. Database Indexes

Inspect the Prisma schema and add appropriate indexes for cursor pagination.

Likely candidates:

```text
createdAt
id
publicationDate
type
category
```

For search/filter combinations, add indexes based on actual query patterns.

Do not blindly add dozens of indexes.

---

# 35. Prisma

Use Prisma queries that support stable cursor pagination.

Where Prisma's cursor semantics don't fit the exact compound ordering required, implement a robust keyset condition using:

```text
WHERE
    createdAt < cursor.createdAt
    OR (
        createdAt = cursor.createdAt
        AND id > cursor.id
    )
```

The exact condition must match the ordering direction.

Do not introduce skipped or duplicated records.

---

# 36. Cursor Security

Never blindly trust decoded cursor values.

Validate:

```text
cursor structure
cursor types
cursor values
```

Malformed cursors should return:

```text
400 Bad Request
```

rather than crashing the route.

---

# 37. Maximum Page Size

Prevent clients from requesting:

```text
?limit=100000
```

Set:

```text
default = 20
maximum = 50
```

For example:

```text
?limit=20
```

If the client requests 1000:

```text
limit = 50
```

or return a validation error.

Prefer a server-enforced maximum.

---

# 38. API Response Metadata

Optionally return:

```json
{
  "items": [],
  "nextCursor": "...",
  "hasMore": true,
  "count": 20
}
```

Do not calculate an expensive total count for every request unless necessary.

The application should not depend on:

```text
totalResults
```

for infinite scrolling.

---

# 39. Infinite Discovery Feed

Create a dedicated discovery feed API:

```text
GET /api/discover/feed?cursor=...
```

This should mix:

* popular
* recent
* obscure
* diverse categories
* open-access works
* classics

The feed should avoid returning 20 nearly identical physics papers.

Introduce topic diversity.

Example:

```text
Physics
AI
History
Biology
Philosophy
Mathematics
Physics
Literature
```

rather than:

```text
Physics
Physics
Physics
Physics
Physics
...
```

---

# 40. "Infinite Rabbit Hole" UX

The application should eventually allow:

```text
Paper
 ↓
Related
 ↓
Related
 ↓
Author
 ↓
Another paper
 ↓
Topic
 ↓
Book
 ↓
Another topic
 ↓
...
```

The user should always have something else interesting to explore.

Infinite scrolling is therefore not just a technical feature.

It is part of the core product philosophy:

> **There is always another interesting thing to read.**

---

# 41. Acceptance Tests

Verify all of the following.

### Search

```text
Search physics
↓
20 results
↓
scroll
↓
20 more
↓
scroll
↓
20 more
```

No duplicates.

---

### Filter

```text
All
↓
switch to Papers
↓
results reset
↓
scroll
↓
more Papers
```

No Books mixed in.

---

### Query change

```text
physics
↓
request
↓
change to biology
↓
physics request cancelled
↓
biology results shown
```

No stale physics results.

---

### End

```text
results
↓
more
↓
more
↓
hasMore=false
↓
end-of-results UI
```

No additional requests.

---

### Error

```text
load page
↓
network error
↓
existing content remains
↓
Retry
↓
same cursor requested
```

---

### Refresh

Search URL:

```text
/search?q=physics
```

Refresh browser.

The same search should load correctly.

---

# 42. Final UX Requirement

The user should almost never consciously think about pagination.

They should simply experience:

```text
Discover
↓
Scroll
↓
Discover
↓
Scroll
↓
Discover
↓
Scroll
↓
"Wait, what is THIS?"
↓
Open work
↓
Rabbit hole
```

The infinite scroll must feel **instant, smooth, intentional, and endless**, while the backend remains efficient through cursor pagination, caching, deduplication, and controlled external API usage.

Before modifying code, inspect the existing search routes, Prisma schema, client components, and current API response shapes.

Preserve all existing functionality.

Implement incrementally.

After implementation, run:

```bash
npx prisma db push
npm run build
```

and test the actual running application.

Fix any TypeScript, Prisma, hydration, API, or client-side state issues before considering the feature complete.
