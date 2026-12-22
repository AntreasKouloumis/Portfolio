# Graph Report - Portfolio  (2026-12-22)

## Corpus Check
- 33 files · ~12,991 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .jsonc 1)

## Summary
- 152 nodes · 219 edges · 17 communities (8 shown, 9 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3ab59ad1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [id].astro
- content
- Base.astro
- pages.mjs
- package.json
- index.ts
- ComingSoon.astro
- antreaskouloumis.com
- content.config.ts

## God Nodes (most connected - your core abstractions)
1. `content` - 9 edges
2. `fields` - 9 edges
3. `buildPages()` - 9 edges
4. `galleryFor()` - 6 edges
5. `fields` - 5 edges
6. `projectStill()` - 5 edges
7. `publicExists()` - 5 edges
8. `fetch()` - 5 edges
9. `scripts` - 4 edges
10. `@fontsource-variable/inter` - 4 edges

## Surprising Connections (you probably didn't know these)
- `pagesFolders()` --calls--> `buildPages()`  [EXTRACTED]
  astro.config.mjs → scripts/pages.mjs
- `projectStill()` --indirect_call--> `publicExists()`  [INFERRED]
  src/lib/format.ts → src/lib/media.ts
- `projectStill()` --calls--> `galleryFor()`  [EXTRACTED]
  src/lib/format.ts → src/lib/media.ts

## Import Cycles
- None detected.

## Communities (17 total, 9 thin omitted)

### Community 0 - "[id].astro"
Cohesion: 0.10
Nodes (18): Props, Snippet, snippets, byListOrder(), byRecency(), duration(), month(), MONTHS (+10 more)

### Community 1 - "content"
Cohesion: 0.11
Nodes (21): content, fields, filename, format, label, name, path, type (+13 more)

### Community 2 - "Base.astro"
Cohesion: 0.12
Nodes (12): canonical, count, counters, dialog, frame, ogImage, Props, rows (+4 more)

### Community 3 - "pages.mjs"
Cohesion: 0.16
Nodes (15): pagesFolders(), buildPages(), downloadExt, fresh(), image(), imageExt, outDl, outImg (+7 more)

### Community 4 - "package.json"
Cohesion: 0.14
Nodes (17): dependencies, astro@^7.4.13, @fontsource-variable/inter@^5.3.0, @fontsource-variable/jetbrains-mono@^5.3.0, @fontsource-variable/space-grotesk@^5.3.0, name, private, scripts (+9 more)

### Community 5 - "index.ts"
Cohesion: 0.31
Nodes (8): unveiled, Env, fetch(), OPEN, readCookie(), redirect(), safePath(), token()

### Community 6 - "ComingSoon.astro"
Cohesion: 0.33
Nodes (6): field, next, params, year, markPaths, markViewBox

### Community 7 - "antreaskouloumis.com"
Cohesion: 0.40
Nodes (4): antreaskouloumis.com, Content, Deploy, Run it

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `astro` connect `package.json` to `pages.mjs`, `content.config.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `[id].astro` be split into smaller, more focused modules?**
  _Cohesion score 0.10252100840336134 - nodes in this community are weakly interconnected._
- **Why does `unveiled` connect `index.ts` to `Base.astro`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `content` be split into smaller, more focused modules?**
  _Cohesion score 0.10822510822510822 - nodes in this community are weakly interconnected._
- **Why does `@fontsource-variable/inter` connect `package.json` to `Base.astro`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `Base.astro` be split into smaller, more focused modules?**
  _Cohesion score 0.12380952380952381 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._