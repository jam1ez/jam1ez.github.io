# Portfolio

Static portfolio site for GitHub Pages. No build step: plain HTML, CSS and a little JS.

```
index.html          main page
404.html            GitHub Pages not-found page
assets/style.css    design tokens, layout, light + dark themes
assets/main.js      scroll reveal, count-up stats, progress line, footer year
assets/robots.js    3D robot viewer (three.js wireframe)
assets/favicon.svg
tools/blossom.py    generates the ASCII cherry-blossom art: run `python3 tools/blossom.py` to rewrite it in index.html (pink) and mockups/poster-ink.html, poster-blue.html (compare at mockups/compare.html)
mockups/            earlier design directions and colour variants (git-ignored, not published)
.nojekyll           tells Pages to serve files as-is
```

## Edit

Contact links (email, GitHub, Instagram) are in the hero notes and the contact section of `index.html`.
Add a `resume.pdf` next to `index.html` or remove that link.
Colors and fonts live at the top of `assets/style.css`.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy to GitHub Pages

1. Create a repo named `jam1ez.github.io` (serves at the root URL) or any name (serves at `/repo-name/`).
2. Push this folder's contents to the `main` branch.
3. Repo **Settings → Pages → Build and deployment**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`.
4. Site goes live at `https://jam1ez.github.io/` within a minute or two.

If you use a project repo (not `username.github.io`), the 404 page's absolute `/assets/...` paths need the repo name prefixed.

## Robot viewer

The "robots" section shows each robot as a slowly rotating black-and-white wireframe.
Drop the model into `assets/robots/` with this name:

```
assets/robots/pushback-worlds.glb    2025–26 worlds robot
```

Until the file exists, a placeholder robot is shown. The label and file name are the
`<button data-src=... data-note=...>` line in the robots section of `index.html`.

Shrink exports before committing (GitHub rejects files over 100 MB):

```bash
npx @gltf-transform/cli optimize robot.glb robot-web.glb --compress draco --texture-compress webp
```

## Link preview image

`assets/og.png` is a 1200×630 screenshot of the hero. Regenerate after changing the art:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1200,630 --virtual-time-budget=4000 --screenshot="$PWD/assets/og.png" "file://$PWD/index.html"
```

## Analytics

Page views go to GoatCounter at https://jam1ez.goatcounter.com (no cookies).
