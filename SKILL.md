---
name: Design Plan
description: Headed web scouting skill. Given a user prompt (query), captures multi-site search-page screenshots and outputs a CSV of per-site search evidence for moodboard/report workflows. Includes strong close/cleanup to avoid accumulating Chrome for Testing instances on macOS.
read_when:
  - User asks to search multiple sites for images, palettes, or design inspiration and return a CSV of results.
  - User wants a reusable workflow/skill for repeated multi-site scouting.
metadata: {"clawdbot":{"emoji":"🎯","requires":{"bins":["node","agent-browser"],"notes":["macOS may show many 'Google Chrome for Testing' icons; this skill closes sessions and can pkill as a fallback."]}}}
allowed-tools: Bash(agent-browser:*)
---

# Design Plan

This skill takes the **user’s prompt** as the search query. Nothing is hard-coded.

Trigger phrase suggestion (for chat): **design plan**

## What it does
- For each site in the default list (or a user-provided subset):
  1) Opens the site search URL in **headed** mode.
  2) Captures **3 search-page screenshots** while scrolling down the results.
  3) Records one CSV row of search evidence per site: `site,name,page_url,image_url`.
     - `name` is a search-evidence label such as `Pinterest search (screenshot)`.
     - `page_url` is the search URL.
     - `image_url` is currently left blank in screenshot-first mode.
- Always **closes the browser session after each site**.
- On macOS, optionally runs a **cleanup** to kill leftover `Google Chrome for Testing` processes if needed.

## Defaults
- `N=3` remains the default CLI parameter, but the current screenshot-first workflow focuses on per-site search evidence rather than item-level extraction.
- Query = **exact user prompt**, only URL-encoded / slugified per site.
- Runs in headed mode.
- Search-page screenshots use an enlarged fixed viewport for better readability.

## Output
- `out/results.csv`
- `out/skipped.csv` (site, search_url, reason)
- `out/screenshots/` (search-page screenshots)

## Run

### Low-level scraper only

```bash
node {baseDir}/scripts/run.mjs "<your query>" --n 3
```

Examples:

```bash
node {baseDir}/scripts/run.mjs "2026 年度配色方案" --n 3
node {baseDir}/scripts/run.mjs "cyberpunk neon palette" --n 5 --sites unsplash,pexels,pixabay
```

### Recommended: single-query automated pipeline

This is the preferred entrypoint for campaign/festival work. It will:
- build/publish a moodboard run
- verify screenshot completeness (4 sites × 3 screenshots)
- retry automatically if incomplete
- retry only missing/incomplete sites on later attempts
- update `campaign_index.json` automatically when the query maps to a known campaign node

```bash
node {baseDir}/scripts/auto-campaign.mjs "<your query>"
```

Examples:

```bash
node {baseDir}/scripts/auto-campaign.mjs "618 海报"
node {baseDir}/scripts/auto-campaign.mjs "清凉季 海报" --max-attempts 4
node {baseDir}/scripts/auto-campaign.mjs "3.8节 海报" --no-index
```

### Recommended: batch pipeline

Run multiple campaign queries sequentially. Each query goes through the same auto-retry + completeness checks:

```bash
node {baseDir}/scripts/auto-campaign-batch.mjs "3.8节 海报" "出游季 海报" "放价季 海报" "618 海报" "清凉季 海报"
```

## Options
### `run.mjs`
- `--n <number>` retained for compatibility (default 3); current screenshot-first mode does not use it for item-level extraction
- `--sites <comma list>` override default site list (ids from `sites.json`)
- `--out <path>` output CSV path (default `out/results.csv`)
- `--skipped <path>` skipped CSV path (default `out/skipped.csv`)
- `--screenshots <path>` screenshot output dir (default `out/screenshots`)
- `--interactive` pause for user-assisted login/verification/consent completion when needed
- `--no-pkill` do not run the macOS fallback cleanup

### `auto-campaign.mjs`
- `--n <number>` items per site (default 3)
- `--max-attempts <number>` maximum end-to-end attempts (default 4)
- `--no-index` build/publish only; do not update `campaign_index.json`

### `auto-campaign-batch.mjs`
- `--n <number>` items per site (default 3)
- `--max-attempts <number>` per-query maximum attempts (default 4)
- `--no-index` do not update `campaign_index.json`

## Notes / Limitations
- Some sites (Pinterest/Behance/Dribbble/Muzli/etc.) may show login walls, verification, or block automation. Those get recorded to `skipped.csv`.
- For palette sites like ColorHunt, `image_url` is the palette OG preview image.
- The automated campaign pipeline currently treats completeness as: 4 target sites × 3 screenshots each.
- If a query still cannot reach full completeness after the maximum attempts, the pipeline keeps the best run and exits non-zero so the caller can inspect it.
- The current targeted retry works at the site level (retry missing/incomplete sites), not yet at the individual screenshot index level.
ay reduce login-wall friction in some cases, but they do not guarantee bypass of site authentication or anti-bot defenses.
