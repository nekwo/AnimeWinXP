# `exe.bot/research` — WinXP Research App Plan

## Goal
Add a native Windows XP **Research** application inside `AnimeWinXP` with two distinct entry behaviors:
1. **From Home (`exe.bot`)**: Opening **Research** from the Desktop icon, Start Menu, or `My Computer` opens the Research window **on top of** the existing desktop without clearing or muting the default windows (`My Computer` + the 5 `Windows Media Player` loops).
2. **Direct Route (`exe.bot/research` and `exe.bot/research/<slug>`)**: Visiting `/research*` boots into a **clean WinXP desktop** with **only** the Research window open (centered and generously sized on desktop, maximized on mobile), while keeping the XP wallpaper, desktop icons, and Start bar underneath so visitors can still explore the portfolio.

---

## Window Style Sketch (Recommended: Classic XP `.chm` HTML Help Viewer)

Modeled after Windows XP's **HTML Help (`hh.exe`) / Explorer** hybrid: nostalgic Luna beige chrome on the outside, distraction-free academic reading on the inside.

```text
+----------------------------------------------------------------------------------+
| [📖] Research Viewer - Mechanism Design Notes                 [_] [□] [X]        | <- Standard WinXP Luna Titlebar
+----------------------------------------------------------------------------------+
| File   View   Go   Help                                                     [⊞]  | <- WindowDropDowns + XP corner flag
+----------------------------------------------------------------------------------+
| [◧ Hide] | [⬅ Back] [➡ Fwd] [↻ Refresh] [🏠 Index] | [🔗 Copy Link] [🖨 Print] [↗ Reader] |
+----------------------------------------------------------------------------------+
| Location: [📄 C:\Research\mechanism-design.md                          ▾] [exe.bot/research/...] |
+------------------------+---------------------------------------------------------+
| [Contents][Outline][Search]|                                                     |
| +--------------------+ |   MECHANISM DESIGN NOTES                                |
| | 📁 01 - Economics  | |   2026-12-01  •  8 min read  •  [exe.bot/research/...]  |
| |   📄 Overview      | |   ---------------------------------------------------   |
| |   📄 CAES Notes  < | |                                                         |
| | 📁 02 - Systems    | |   Abstract — Clean selectable serif/sans prose on a     |
| |   📄 Consensus     | |   crisp white sheet (max-width ~72ch), supporting       |
| |                    | |   GFM tables, code blocks, figures, and KaTeX math.     |
| |                    | |                                                         |
| |                    | |   ## 1. Introduction                                    |
| |                    | |   ...                                                   |
| +--------------------+ |                                                         |
+------------------------+---------------------------------------------------------+
| Done                                                    6 min read  | - 100% +   | <- XP Sunken Status Bar
+----------------------------------------------------------------------------------+
```

### Locked-In Style Decisions
- **Window Chrome**: Classic XP HTML Help (`.chm` / `hh.exe`) — Luna menu + function toolbar + collapsible `Contents` / `Outline` / `Search` left tree + white reading pane.
- **Document Typography**: Academic Paper — crisp `Georgia` serif prose, GFM tables, code blocks, and KaTeX LaTeX math (`$...$` and `$$...$$`).
- **Content Source (GitHub Raw CDN + Local Fallback)**:
  - Primary source is a public GitHub repository (`nekwo/research` by default, configurable via `VITE_RESEARCH_REPO`, `VITE_RESEARCH_BRANCH`, `VITE_RESEARCH_PATH`) served via `https://raw.githubusercontent.com/...` so papers can be published/edited via `git push` without rebuilding `AnimeWinXP`.
  - **Step A**: Try `${rawBaseUrl}/index.json` manifest first (zero GitHub API rate limits).
    - **Publish switch (`"published": true | false`)**: Each entry in `index.json` supports a `"published"` boolean (`true` or omitted = live on `exe.bot/research`; `false` = hidden from both the Research Viewer and `scripts/generate-research-og.mjs`). When `index.json` is present, discovery stops at the manifest and will not fall back to the GitHub Tree API, preventing unpublished drafts from appearing in the viewer.
  - **Step B**: Fall back to GitHub Git Tree API (`?recursive=1`, cached 5 min in `localStorage`) to discover `.md` files automatically when `index.json` is absent.
  - **Step C**: Fall back cleanly to bundled seed notes (`src/research/posts/*.md`) when the remote repo is unreachable or not yet created.

---

## Step-by-Step Implementation Plan

### Step 1: Content & Markdown Pipeline (`src/research/`)
- Install `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, and `katex`.
- Create `src/research/config.js` for GitHub Raw CDN configuration (`VITE_RESEARCH_REPO`, `VITE_RESEARCH_BRANCH`, `VITE_RESEARCH_PATH`).
- Create `src/research/parser.js` with a browser-safe YAML-like frontmatter parser (`title`, `date`, `category`, `summary`, `tags`, `order`), heading extractor (`h2`/`h3` ignoring fenced code blocks), reading time calculator, and search plain-text stripper.
- Create `src/research/index.js` implementing 3-tier discovery (`index.json` -> GitHub Tree API -> bundled `src/research/posts/*.md` via `import.meta.glob`), on-demand `raw.githubusercontent.com` fetching with `sessionStorage` + in-memory caching, cache-busting `Refresh`, background prefetch for Search, and relative image/link resolution against `rawBaseUrl`.

### Step 2: Build the `Research` WinXP App (`src/WinXP/apps/Research/`)
- **`index.jsx`**: Main XP window layout:
  - Top menu bar reusing `WindowDropDowns` (`File`, `View`, `Go`, `Help`).
  - XP Function Bar reusing existing icons in `src/assets/windowsIcons/` (`337(32x32).png` / `318(32x32).png` Hide/Show, `back.png`, `forward.png`, `refresh.png`, `home.png` Index, `links.png` Copy Link, `17(32x32).png` Print, `ie-paper.png` Reader mode).
  - Address bar displaying `C:\Research\<slug>.md` with an `exe.bot/research/<slug>` pill.
  - Resizable/collapsible left navigation pane (`Contents` folder tree, `Outline` auto-extracted `h2`/`h3` headings for active doc, `Search` instant filter with lazy remote body prefetch). Auto-collapses when window width `< 680px`.
  - Right reading pane (`ArticleView.jsx` + `ResearchIndex.jsx`):
    - **Critical CSS fix**: Override the global `*:not(input):not(textarea) { user-select: none; }` rule in `src/WinXP/index.jsx` with `&, & * { user-select: text; -webkit-user-select: text; }` inside the reading pane so readers can highlight/copy text, equations, and code.
    - Clean academic typography, KaTeX styling, relative GitHub Raw image resolution, Copy Link toast feedback, Reader mode, and `@media print` clean paper printing.
  - Bottom XP status bar showing fetch/done status, reading time, and zoom controls (`- 100% +`).

### Step 3: Register App & Entry Points (`src/WinXP/apps/index.jsx`, `Footer`, `MyComputer`)
- Add `Research` to `appSettings` and `defaultIconState` in `src/WinXP/apps/index.jsx`.
- Wire Start Menu (`src/WinXP/Footer/FooterMenu.jsx` + `src/WinXP/index.jsx` `onClickMenuItem`) for `Research` (and `My Documents`).
- Add a `Research` folder shortcut inside `My Computer` (`src/WinXP/apps/MyComputer/index.jsx`).

### Step 4: Route-Aware Boot & Clean URL Sync (`src/WinXP/index.jsx`)
- Parse `window.location.pathname`:
  - **Home (`/`)**: Uses existing `defaultAppState` (`My Computer` + 5 `MediaPlayer` windows). Opening Research later via icon/menu dispatches `ADD_APP` without touching open windows.
  - **Research (`/research` or `/research/<slug>`)**: Boots with **only** the `Research` window open (centered generously on desktop, maximized on mobile `< 800px`), passing `injectProps: { initialSlug: slug, isCleanRoute: true }`.
- Sync URL via `window.history.pushState` when in `/research` mode, listen to `popstate`, and update `document.title` (`<Doc Title> — exe.bot`).

### Step 5: Per-Doc Social Preview HTML Generation (`scripts/generate-research-og.mjs`)
- Hook `"build": "vite build && node scripts/generate-research-og.mjs"` in `package.json`.
- Emit `dist/research/index.html` with clean `"Research — exe.bot"` OpenGraph metadata, and optionally fetch remote `index.json` (falling back gracefully if 404) + local `src/research/posts/*.md` to emit `dist/research/<slug>/index.html` files without failing the build if `nekwo/research` does not exist yet.

### Step 6: Verification
- Run `npm run lint` and `npm run build` (verifying `dist/research/index.html` and `dist/research/<slug>/index.html` generation).
