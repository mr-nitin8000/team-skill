# Website source

`docs/` is the GitHub Pages site. Never edit it by hand. It is built from this folder.

```bash
node site/build.mjs site/icons .     # writes docs/
```

- `template.html` is the page. `build.mjs` fills in the logos, agent list, FAQ and SEO files.
- `og.html` is the social preview. Screenshot it at 1200x630 into `docs/og.png`.
- `icons/` are agent logos from Simple Icons (CC0).
- `../brand/` holds the logo and the palette: Graphite #0F1117, Surface #1A1D26, Muted #2A2F3A, Ivory #F5F0E8, Primary #E58A32, Accent #FFB366.
