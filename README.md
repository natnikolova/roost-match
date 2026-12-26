# Roost Match

Joins trees from a Ground Level Tree Assessment (GLTA) to their potential roost features (PRFs) and saves one tidy spreadsheet. It runs entirely in your browser: your files are never uploaded.

Still being built. See the [spec](docs/SPEC.md), the [glossary](GLOSSARY.md) and the open issues.

## Development

```sh
npm install
npm run samples  # writes made-up tree and PRF files to sample-files/, for trying the app
npm run dev
npm test
npm run build    # type check, then the production build in dist/
```
