# Roost Match

Joins trees from a Ground Level Tree Assessment (GLTA) to their potential roost features (PRFs) and saves one tidy spreadsheet. It runs entirely in your browser: your files are never uploaded.

Still being built. See the [spec](docs/SPEC.md), the [glossary](GLOSSARY.md) and the open issues.

## Development

```sh
npm install
npm run samples  # writes made-up tree and PRF files to sample-files/, for trying the app
npm run samples -- --large  # the same for a survey of 160 or so trees
npm run dev
npm run art      # redraws the artwork in src/art/ from the scripts in art/
npm test
npm run build    # type check, then the production build in dist/
```

## Fonts and artwork

Headings are set in [Grenze](https://fontsource.org/fonts/grenze) and everything else in [Atkinson Hyperlegible Next](https://fontsource.org/fonts/atkinson-hyperlegible-next). Both are under the SIL Open Font License 1.1, bundled with the app, and their licences are in [public/font-licences.txt](public/font-licences.txt). The artwork was made for this app.
