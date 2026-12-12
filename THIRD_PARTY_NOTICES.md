# Third-party notices

Original Utility404 source and artwork use the MIT license. The Studio landscape, toolbox mark and pixel sprites are original Utility404 artwork. The former R4 illustration remains a benchmark fixture. The following runtime packages retain their upstream licenses. The package versions and integrity hashes are locked in `package-lock.json`.

| Component | License |
| --- | --- |
| React, React DOM and scheduler | MIT |
| Lucide | ISC |
| Inter | SIL Open Font License 1.1 |
| Space Grotesk (retained package, unused by Studio UI) | SIL Open Font License 1.1 |

See the license files shipped by each package for copyright notices and terms. Build and test dependencies are also recorded in the lockfile.

| Image and archive component | License |
| --- | --- |
| ExifReader | MPL-2.0 |
| @zip.js/zip.js | BSD-3-Clause |
| @xmldom/xmldom (ExifReader dependency) | MIT |

ExifReader is distributed unmodified as a separately loaded module. Its corresponding source is included in the upstream npm release. The ExifReader license and source are at [ExifReader](https://github.com/mattiasw/ExifReader).

| PDF component | License or notice |
| --- | --- |
| pdf-lib, @pdf-lib/standard-fonts and @pdf-lib/upng | MIT |
| @pdf-lib/fontkit 1.1.1 | MIT, with bundled Apache-2.0 and MIT components |
| pako | MIT and zlib notices |
| PDF.js | Apache-2.0 |
| Liberation Sans 2.1.5, from Debian fonts-liberation 1:2.1.5-3 | SIL Open Font License 1.1 |
| PDF.js CMaps, Foxit standard fonts and color profile | License files in the corresponding `pdf-assets` directories |
| PDF.js OpenJPEG, JBIG2 and qcms | BSD, Apache, MIT and other notices in `pdf-assets/wasm` |

The PDF watermark uses fontkit only with the bundled Liberation Sans Regular font. The locked fontkit version dates to 2020 and has a dedicated lazy chunk. The Unicode watermark code loads it on demand. The browser distribution includes [fontkit and bundled notices](vendor/licenses/fontkit-1.1.1-NOTICE.txt).

The self-hosted PDF assets exclude the older GPL Liberation fonts and the optional QuickJS scripting runtime. The substitute fonts are the original unmodified TTFs from Debian. Their copyright and license are in [vendor/liberation-sans/LICENSE](vendor/liberation-sans/LICENSE). Other resources are copied unmodified with the upstream licenses.

The passphrase generator incorporates the [English BIP-39 word list](https://github.com/bitcoin/bips/blob/master/bip-0039/english.txt) under the MIT terms of [BIP-39](https://github.com/bitcoin/bips/blob/master/bip-0039.mediawiki). Authors are Marek Palatinus, Pavol Rusnak, Aaron Voisine and Sean Bowe. Utility404 samples this dictionary independently for passphrases.

| Developer and design component | License |
| --- | --- |
| Prettier, @prettier/plugin-xml, Papa Parse, SQL Formatter, entities and marked | MIT |
| YAML and saxes | ISC |
| diff | BSD-3-Clause |
| DOMPurify | Apache-2.0, available upstream as a dual license with MPL-2.0 |
| qr | MIT, available upstream as a dual license with Apache-2.0 |

The packages and their dependencies are recorded in the lockfile. Tool parsers, code formatters and QR routines load on demand.

Production builds include `dist/licenses/runtime.json` and the corresponding license and notice files for installed runtime packages. The build excludes optional Node-native canvas binaries from the browser distribution. Where the npm tarball omits a notice, the source includes the [saxes ISC license](https://github.com/lddubeau/saxes/blob/v6.0.0/LICENSE) and the [CC0 1.0 legal code](https://creativecommons.org/publicdomain/zero/1.0/legalcode) used by railroad-diagrams.
