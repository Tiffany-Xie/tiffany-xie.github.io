# Repository notes

Repository: `Tiffany-Xie/tiffany-xie.github.io`.

- Fetch `origin/main` and check the working tree before editing. Preserve unrelated changes.
- Edit `public/`; `dist/` is generated. Keep the existing design and wording unless the requested change calls for it.
- Run `node scripts/build.mjs && node scripts/check.mjs` before pushing.
- Check layout and interaction changes at desktop and phone widths.
- Use a branch and pull request for agent updates.
- Keep `.github/workflows/pages.yml` as the single workflow: pull requests are checked, and `main` is published to GitHub Pages.
