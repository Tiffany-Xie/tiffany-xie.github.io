# Project instructions

## Source of truth

- This is Ningrui Xie's personal academic website.
- Repository: `Tiffany-Xie/tiffany-xie.github.io`, public.
- Published URL: `https://tiffany-xie.github.io/`.
- GitHub main is the source of truth. Fetch before editing, inspect the working tree, and preserve unrelated changes.
- Read README.md and site.config.json before editing.

## Implementation

- Edit public/ and the configuration or scripts. Never hand-edit generated dist/.
- Preserve existing writing, design, portrait, and protein/string interaction unless the user requests changes.
- Keep the website static, accessible, responsive, and dependency-free unless a new requirement warrants a change.
- Keep styles in assets/css/style.css, navigation in assets/js/main.js, and animation in assets/js/strings.js.
- Only dist/ is published as the website. Do not copy project documentation, scripts, Git history, or credentials into it.
- The current supervisors' names are bold links. Past supervisors remain ordinary links to preserve the visual hierarchy.

## Validation and release

- Run `node scripts/build.mjs && node scripts/check.mjs` before pushing.
- For layout or behavior changes, inspect the local preview at desktop and mobile widths and check the affected controls.
- Use a change branch and Pull Request for future updates. Review locally; publish when the user requests it or has already authorized it. Do not ask again without a concrete new requirement.
- .github/workflows/pages.yml is the only CI and publication workflow. Pull requests are checked; main is checked and deployed to GitHub Pages.
- Do not recreate Cloudflare Pages, add a competing deployment pipeline, or force-push main.
- After changing the GitHub username, follow the migration checklist in README.md, including the repository name, canonical URL, profile link, and local remote.

## Other resources

- Do not purchase domains, change domain renewal, or add paid services without a new explicit request.
- Preserve the independent bridge.ningruixie.dev DNS record and its Cloudflare Tunnel.
- Store no credentials or tokens in the project or Git history.
