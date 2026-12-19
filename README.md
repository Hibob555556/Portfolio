# Portfolio

GitHub Pages serves the committed HTML and assets at the repository root. Keep the existing Pages source, CNAME, and URLs. The workflows do not deploy. CodeQL can upload security results. Other checks use read-only repository access.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run check` to generate and validate the site. Run `npm run serve` for a local preview at http://127.0.0.1:8080.

Edit Eleventy templates in `_src`. Shared files live in `_src/_includes`. CSS and browser scripts live in `styles` and `scripts`. The build copies licensed variable fonts and converts the two source images in `_artwork` to WebP. Commit both source changes and generated output. Run `npm run build` again after changing templates.

To publish a post, add a template in `_src/blog` using a current article as a starting point. Update the canonical URL, social and structured metadata, publication and modification dates, description and heading. Add the article card to the blog index. The build derives RSS entries and sitemap URLs from rendered pages. When deleting a page, remove its template, published HTML file and incoming links together.

## Verification

- `npm run check` builds the site, lints code, validates HTML and checks local URLs, fragments, assets and CSS class usage.
- `npm test` checks RSS, sitemap coverage, article discovery and canonical URLs, then runs Playwright and axe in desktop and touch-enabled layouts on Chromium, Firefox and WebKit. Browser tests cover image decoding, keyboard access, responsive navigation, script failures, reduced motion and demo playback. Run `npx playwright install chromium firefox webkit` once after installing dependencies.
- `npm run performance` uses Lighthouse CI with Chrome. Reports are stored locally in `.lighthouseci/reports`. The homepage and blog must each reach 90 performance and 95 accessibility, with a layout shift score at most 0.1 and a transfer budget of 1.2 MB.
- GitHub Actions runs the checks on pushes and pull requests. A separate weekly workflow checks external HTTPS links. Review failures for rate limits or sites that block automated requests.

## Continuous integration

The **Portfolio verified** job aggregates the parallel build, dependency audit, CodeQL scan, browser matrix, visual comparison and Lighthouse checks. High or critical npm advisories fail the audit. Dependabot checks packages and pinned actions weekly. CodeQL publishes findings under Security.

Set BROWSER to chromium, firefox or webkit for a single engine. Set COVERAGE to 1 for Chromium JavaScript coverage under coverage/. Failed tests retain screenshots and traces. GitHub stores browser artifacts for 14 days.

Run `npm run visual` with a baseline checkout at _reference/ or set VISUAL_BASE to its location. The job captures the homepage, blog and demo at two widths in the same Chromium environment. Review the before, after and diff images in visual-comparison. Changes above 0.2% generate warnings for review. Capture failures block the check.

Lighthouse records scores, LCP, layout shift and transfer size in job summaries and keeps reports for 90 days. Scheduled runs measure production separately from local builds. The Pages smoke workflow checks the live domain on successful github-pages deployments and daily. Run `npm run smoke` for a manual check.
