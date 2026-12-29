## 1. Guides
- [x] 1.1 Course reader, Vietnamese names, page, index and sitemap renderers, with tests
- [x] 1.2 Build script in `build:next`

## 2. Site
- [x] 2.1 Canonical, link preview, robots, noindex, one language rule, footer link
- [x] 2.2 Checked on the Cloudflare build and in the browser at 1280 and 390 px

- [x] 2.3 Reviewed with the claude-seo skill's checks (read only, nothing installed): titles within 60 characters, fuller
  descriptions, lighter board, publisher logo, x-default in the sitemap, home page no longer sends visitors to `/onboarding`

## 3. Release
- [x] 3.1 Deployed and checked on the live site
- [x] 3.2 Owner adds the site to Google Search Console and submits the sitemap

## Notes
- 2026-12-29 claude: stopped at 3.1; next: fast-forward main (no migration), check the live site, then the owner submits the sitemap in Search Console; checked on the OpenNext build with wrangler dev. open: none
- 2026-12-29 claude: b9c1a41 is live on main (3.1 done); the 2.3 fixes follow. open: owner to decide on www and http → https redirects in Cloudflare (www is 404, http answers 200)
- 2026-12-29 claude: 97985e4 is live; owner approved the redirects: Cloudflare zone rule "www to apex" (301, ruleset 80f3b221) and Always Use HTTPS on, both checked live. next: 3.2 (owner), then archive. open: none
- 2026-12-29 claude: owner submitted the sitemap in Search Console; status success, 102 pages found. open: none
