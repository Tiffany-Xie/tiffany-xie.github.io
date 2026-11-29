# Ningrui Xie

[Personal website](https://tiffany-xie.github.io/), built with HTML, CSS and JavaScript and hosted on GitHub Pages.

## Editing

- [Page content and links](public/index.html)
- [Styles](public/assets/css/style.css)
- [Portrait](public/assets/images/me.jpg)
- [Protein and string animation](public/assets/js/strings.js)
- [Site URL](site.config.json)

Files can be edited directly on GitHub. Commits to `main` are checked and published automatically. For changes you want to review first, use a branch and pull request.

## Local preview

Requires Node.js 24 and Python 3. There are no packages to install.

```sh
node scripts/build.mjs && node scripts/check.mjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open <http://localhost:8000>. After editing, run the build again and refresh the page.

## Deployment

[pages.yml](.github/workflows/pages.yml) builds the site and publishes `dist/`. Pull requests run the checks without publishing. Edit files in `public/`; `dist/` is generated and is not committed.

If the GitHub username changes, rename the repository to `<username>.github.io` and update the site URL, profile link and Git remote.
