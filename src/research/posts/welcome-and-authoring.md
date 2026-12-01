---
title: "Welcome & Authoring Research Notes"
date: "2026-12-01"
category: "00 - Meta & Guides"
order: 1
tags: ["guide", "markdown", "katex", "github-cdn", "publishing"]
summary: "How exe.bot/research loads papers dynamically from GitHub Raw CDN with local fallback, and how to publish new Markdown research notes with git push."
---

## 1. Overview

This viewer is modeled after the classic Windows XP HTML Help (`.chm`) reader. Research papers are authored as standard Markdown (`.md`) files and served directly from a public GitHub repository (`github.com/nekwo/research` by default) via **GitHub Raw (`raw.githubusercontent.com`)**, so you can publish or edit notes with a simple `git push`—without rebuilding the `AnimeWinXP` image.

If the configured remote repository is unavailable or not yet created, the viewer automatically falls back to the bundled seed notes inside `src/research/posts/*.md`.

## 2. Publishing Papers via GitHub Raw CDN

You can configure the remote source via Vite environment variables (`VITE_RESEARCH_REPO`, `VITE_RESEARCH_BRANCH`, `VITE_RESEARCH_PATH`), defaulting to `nekwo/research` on `main`.

### Option 1: Zero-Config Markdown Push (Recommended)

Simply create the public repo `github.com/nekwo/research` and push `.md` files anywhere in the tree (for example, `01-economics/vcg-notes.md` or `mechanism-design.md`):

1. The viewer queries the GitHub Git Tree API (`?recursive=1`, cached for 5 minutes in `localStorage`) to discover all `.md` files (excluding `README.md`).
2. Individual articles are fetched on demand from `raw.githubusercontent.com/nekwo/research/main/<path>` and cached in `sessionStorage`.
3. Click **Refresh** in the toolbar at any time to bust the cache and pull fresh commits immediately.

### Option 2: Optional `index.json` Manifest (Zero API Rate Limits)

For instant category trees, pre-populated abstracts, and zero GitHub REST API calls, commit an `index.json` file at the root of your research repository:

```json
{
  "posts": [
    {
      "slug": "mechanism-design",
      "path": "01-economics/mechanism-design.md",
      "title": "Mechanism Design & Allocation Notes",
      "date": "2026-12-01",
      "category": "01 - Economics & Systems",
      "order": 1,
      "tags": ["mechanism-design", "vcg"],
      "summary": "Working notes on incentive-compatible allocation rules."
    }
  ]
}
```

When `index.json` is present, the viewer reads it directly from `raw.githubusercontent.com` and skips the GitHub Tree API completely.

## 3. Frontmatter & Formatting Reference

Add YAML-style frontmatter at the top of any `.md` file:

```markdown
---
title: "Your Paper Title"
date: "2026-12-01"
category: "01 - Economics"
order: 1
tags: ["mechanism-design", "auctions"]
summary: "A concise abstract shown in the Research Index and link previews."
---
```

### Supported Frontmatter Keys

| Key | Type | Purpose |
| :--- | :--- | :--- |
| `title` | String | Document title shown in the window header, index card, and `<title>`. |
| `date` | String | Publication date (`YYYY-MM-DD`) used in metadata and tie-break sorting. |
| `category` | String | Folder name in the left **Contents** tree and **Research Index** grouping. |
| `order` | Number | Ascending sort order within a category (defaults to `999`). |
| `tags` | List | Inline array (`["a", "b"]`) or YAML bullet list for filtering and search. |
| `summary` | String | Abstract callout shown above the paper and in OpenGraph meta tags. |

### Relative Figures & KaTeX Math

- **Relative images**: Paths like `./figures/diagram.png` or `images/plot.svg` automatically resolve against `raw.githubusercontent.com/<repo>/<branch>/<doc-dir>/...`.
- **Headings (`##`, `###`)**: Automatically extracted into the **Outline** tab with smooth-scroll anchor links.
- **KaTeX Mathematics**: Both inline `$...$` and display `$$...$$` math blocks are rendered cleanly:

$$
\mathcal{L}(\theta) = \mathbb{E}_{x \sim p_{\text{data}}}\!\left[\log p_\theta(x)\right] - \beta\, D_{\mathrm{KL}}\!\left(q_\phi(z \mid x) \,\|\, p(z)\right)
$$

> Tip: Use **Copy Link** in the toolbar to copy the canonical `/research/<slug>` URL, or click **Print** for a clean multi-page paper printout without XP window chrome.
