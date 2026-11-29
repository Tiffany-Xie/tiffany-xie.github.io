# Project instructions

## Ownership and source of truth

- This is Ningrui Xie's personal academic website.
- GitHub repository: `Tiffany-Xie/ningrui-xie-website`, private.
- The current GitHub `main` branch is the source of truth. Fetch before making changes when Git authentication is available; inspect the working tree and preserve unrelated local changes.
- Read README.md and site.config.json before editing.

## Implementation

- Edit public/ and configuration or scripts. Never hand-edit generated dist/.
- Preserve existing writing, visual design, portrait, and the protein/string interaction unless the user requests changes.
- Keep the website static, accessible, responsive, and dependency-free unless a new requirement warrants a change.
- Keep styles in assets/css/style.css, navigation in assets/js/main.js, and the animation in assets/js/strings.js.
- Only dist/ is published. Documentation, configuration, scripts, and Git history must remain outside the published directory.

## Validation and release

- Run `node scripts/build.mjs && node scripts/check.mjs` before pushing.
- For layout or behavior changes, inspect the website in a browser at desktop and mobile widths. Check navigation, portrait loading, Pluck, Sound, and the custom 404 page where relevant.
- Use a change branch and Pull Request for future updates, review the Cloudflare preview, and merge to main when the user requests publication or has explicitly authorized it. A clear deployment instruction is sufficient authorization; do not ask again without a concrete new requirement.
- Cloudflare Pages builds and publishes main automatically; do not add a second competing production deployment workflow.
- Never force-push main or overwrite remote work.

## Domains and cost

- Use the Cloudflare Pages free plan and keep the project's pages.dev URL independently accessible.
- Bind the existing ningruixie.dev domain without forcing the free pages.dev URL to redirect to it.
- Do not purchase a domain, upgrade a plan, change domain renewal, or add paid services without a new explicit request.
- Preserve the existing bridge.ningruixie.dev DNS record and its Cloudflare Tunnel.
- Store no credentials or tokens in the project, Git history, frontend files, or documentation.
