# Southwest Card & Collectible Show

Website for the Southwest Card & Collectible Show (SWCCS) — free-entry card and
collectible shows and Trade Days in Las Cruces, NM. Built for collectors, by collectors.

**Live site:** https://swccshows.com

Eleventy (11ty) + Nunjucks, content editing through [Pages CMS](https://pagescms.org),
deployed to GitHub Pages by GitHub Actions on every push to `main`, and rebuilt three times
a day so past shows drop off on their own.

## Quick start

```bash
npm install
npm start
```

Visit http://localhost:8080/.

## Docs

| File | Purpose |
|---|---|
| `CMS-GUIDE.md` | Plain-language guide for the client editing content in Pages CMS |
| `AGENTS.md` | Architecture and conventions for developers and AI assistants |
| `worker/README.md` | Setting up the optional show desk: table holds and giveaway drawings |
| `VIP-EARLY-ENTRY.md` | How to bring back VIP early entry, removed in December 2026 |
| `CONTRIBUTING.md` | Dev conventions |
| `.pages.yml` | Pages CMS content model |
