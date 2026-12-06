# Website source

`docs/` is the GitHub Pages site, built from this folder.

```bash
npm pack simple-icons && tar xzf simple-icons-*.tgz   # logos, CC0
node site/build.mjs package/icons .
```

`og.html` is the social preview. Screenshot it at 1200x630 into `docs/og.png`.
