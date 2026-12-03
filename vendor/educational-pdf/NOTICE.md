# Local educational PDF dependencies

The platform loads these distributable builds when it exports a PDF. The service worker caches them locally. The build requires no remote script, font, or processing service at runtime.

| Asset | Source | License |
| --- | --- | --- |
| `pdfkit.js` | [PDFKit 0.17.2 browser standalone distribution](https://github.com/foliojs/pdfkit/releases/tag/v0.17.2) | `pdfkit-LICENSE` and bundled notices |
| `bidi.js` | [bidi-js 1.0.3 browser distribution](https://github.com/lojjic/bidi-js) | `bidi-LICENSE` |
| `svg-to-pdfkit.js` | [SVG-to-PDFKit 0.1.8](https://github.com/alafr/SVG-to-PDFKit) | `svg-LICENSE` |
| `harfbuzz-module.js`, `harfbuzz.js`, `harfbuzz.wasm` | [harfbuzzjs 1.6.4 package](https://www.npmjs.com/package/harfbuzzjs/v/1.6.4) | `harfbuzz-LICENSE` and `harfbuzz-core-LICENSE` |

The TrueType files in `fonts/pdf` use the [IBM Plex Sans Arabic](https://github.com/google/fonts/tree/main/ofl/ibmplexsansarabic) regular and bold builds and the [Noto Kufi Arabic](https://github.com/google/fonts/tree/main/ofl/notokufiarabic) instance at weight 600. The symbol fallback is a subset of [Noto Sans Symbols 2](https://github.com/google/fonts/tree/main/ofl/notosanssymbols2). The OFL texts are in `fonts`.
