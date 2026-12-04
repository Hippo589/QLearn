# Build and deliver a classroom-review package

The packaging tool creates a **classroom-review candidate**. It records source and file integrity; it does not certify scientific/visual acceptance, school-device performance or QLearn compatibility.

## Create the archive

First finish code edits and run the relevant tests against the production build. Then run:

```sh
python3 tools/package_release.py
```

On Windows use `py -3 tools/package_release.py` or an installed Python 3 command. No extra Python package is needed. The tool runs `npm run build` itself to prevent accidentally packaging an older `dist/`. Keep the source unchanged while it runs; it fails if the build-input hashes change during the build.

Output is placed in the ignored `release/` directory. The filename includes the source commit and a content hash. An archive checksum is written beside it. An alternative output directory can be given with `--output-dir`.

The complete `dist/` is retained, including its generated licence notice and all public assets. This deliberately avoids fragile asset pruning; measure the actual output against the 25 MB target. The source/review artwork outside `dist/` is not copied.

## What is included

| Item | Purpose |
| --- | --- |
| `site/` | Complete production website, relative paths, local assets and `.vite/license.md`. |
| `README.md` | Local review, delivery and integrity instructions. |
| `serve.mjs`, `serve.py` and platform launchers | Local HTTP servers using Node.js core modules or Python 3; Windows, macOS and Linux launchers prefer Node.js. |
| `ASSET_REGISTER.md` | Asset provenance and licences. |
| `BUILD_PROVENANCE.json` | Source commit, dirty-source flag, input hashes, build configuration and candidacy status. |
| `MANIFEST.json` | File sizes and SHA-256 hashes. |
| `SHA256SUMS.txt` | Checksums for the payload and manifest; excludes itself. |

Only repository-relative source names appear in provenance. The tool does not package Git metadata, local absolute paths, originals, private teaching resources or test recordings.

## Reproducibility

Archive members are sorted and have fixed permissions and timestamps. The default timestamp comes from the source commit; `SOURCE_DATE_EPOCH` can override it. The timestamp is not a test-completion date.

With identical source/build output and packaging toolchain, repeated runs produce the same archive. The source fingerprint covers app files, public assets, package configuration, the packaging script and asset register. A dirty-source flag explicitly identifies changes not captured by the source commit. Use a clean reviewed revision for a final review candidate when possible.

Hashes detect changed files but are not cryptographic signatures or proof of acceptance. Associate test reports and educator feedback with the revision and source/content fingerprints.

## Open locally

Extract the whole archive before starting it. The launchers use an existing **Node.js or Python 3** installation. They prefer Node.js, which is already part of the development setup, and fall back to Python 3. No npm packages or extra installation are needed to run the extracted package.

- Windows: run `start-windows.cmd`.
- macOS: run `start-macos.command`.
- Linux: run `sh start-linux.sh`.
- On any platform with Node.js: run `node serve.mjs`.

They start a server bound to `127.0.0.1` and open `http://127.0.0.1:8765/`. Keep the terminal running while reviewing; press Ctrl+C to stop. Run `node serve.mjs --port 8766` if the default port is occupied, or add `--no-browser` to avoid opening a tab automatically. The platform launchers also pass these options through.

Python 3 remains an alternative: `python3 serve.py`, or `py -3 serve.py` on Windows. It accepts the same `--port` and `--no-browser` options. Both servers use only their standard runtime modules. The Node server supplies the required MIME types for JavaScript, CSS, GLB and the other bundled assets.

An existing approved HTTP server can serve `site/` instead. Node.js/Python is needed only for these optional local launchers, not on an approved hosting service. All app assets are local. Double-clicking `index.html` is not a supported delivery route.

## Authorised QLearn trial

Upload or serve the complete `site/` directory through the approved route, preserving relative paths and the hidden licence directory. Do not upload the local server launchers as executable learning-platform content.

Confirm that the route permits the app's JavaScript, local asset requests and WebGL. Exercise the whole workflow, print output, narrow layout, input alternatives, reset and fallback on the intended student device. Record the candidate revision and actual measurements. A local offline-served test alone does not establish QLearn acceptance.

Use [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) and [SCONE_RUN_SHEET.md](SCONE_RUN_SHEET.md) for the remaining review.
