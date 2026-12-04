#!/usr/bin/env python3
"""Build a reproducible classroom-review candidate using Python's stdlib.

The archive contains the complete Vite dist, local launchers, provenance and
checksums. It does not assert educator acceptance or QLearn compatibility.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE_ROOT = "qlearn-scones-review"
TARGET_BYTES = 25_000_000

SERVER = r'''#!/usr/bin/env python3
"""Serve this extracted review package on localhost without extra dependencies."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import webbrowser

parser = argparse.ArgumentParser(description="Open the QLearn classroom-review package locally.")
parser.add_argument("--port", type=int, default=8765)
parser.add_argument("--no-browser", action="store_true")
args = parser.parse_args()
site = Path(__file__).resolve().parent / "site"
if not (site / "index.html").is_file():
    parser.error("Extract the complete archive before running this launcher.")
try:
    server = ThreadingHTTPServer(("127.0.0.1", args.port),
                                 partial(SimpleHTTPRequestHandler, directory=str(site)))
except OSError as error:
    parser.exit(1, "Could not start the local server: " + str(error) +
                "\nTry another port: python3 serve.py --port 8766\n")
url = "http://127.0.0.1:" + str(server.server_port) + "/"
print("QLearn classroom-review candidate")
print("Open " + url + " in your browser. Press Ctrl+C to stop.")
print("No internet connection is required for the packaged simulation assets.")
if not args.no_browser:
    threading.Timer(0.5, lambda: webbrowser.open(url)).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
'''

NODE_SERVER = r'''#!/usr/bin/env node
// Local review server: Node.js core modules only, no npm installation required.
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const site = join(dirname(fileURLToPath(import.meta.url)), 'site');
let port = 8765;
let openBrowser = true;
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index++) {
  if (args[index] === '--no-browser') openBrowser = false;
  else if (args[index] === '--port') {
    const value = args[++index];
    if (!value || !/^\d+$/.test(value) || Number(value) > 65535) {
      console.error('--port needs an integer between 0 and 65535.');
      process.exit(1);
    }
    port = Number(value);
  } else if (args[index] === '--help') {
    console.log('Usage: node serve.mjs [--port 8765] [--no-browser]');
    process.exit(0);
  } else {
    console.error('Unknown option: ' + args[index]);
    process.exit(1);
  }
}
if (!existsSync(join(site, 'index.html'))) {
  console.error('Extract the complete archive before running this launcher.');
  process.exit(1);
}

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};
function reply(response, code, message) {
  response.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(message);
}
const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    reply(response, 405, 'Method not allowed.');
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    if (pathname.includes('\0')) throw new Error('Invalid path');
  } catch {
    reply(response, 400, 'Invalid request path.');
    return;
  }
  let path = resolve(site, '.' + pathname);
  const fromSite = relative(site, path);
  if (fromSite === '..' || fromSite.startsWith('..' + sep) || isAbsolute(fromSite)) {
    reply(response, 403, 'Path outside this package.');
    return;
  }
  try {
    let details = await stat(path);
    if (details.isDirectory()) {
      path = join(path, 'index.html');
      details = await stat(path);
    }
    if (!details.isFile()) throw new Error('Not a file');
    response.writeHead(200, {
      'Content-Type': types[extname(path).toLowerCase()] || 'application/octet-stream',
      'Content-Length': details.size, 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = createReadStream(path);
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  } catch {
    reply(response, 404, 'File not found in this package.');
  }
});

server.on('error', (error) => {
  console.error('Could not start the local server: ' + error.message);
  console.error('Try another port: node serve.mjs --port 8766');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  console.log('QLearn classroom-review candidate');
  console.log('Open ' + url + ' in your browser. Press Ctrl+C to stop.');
  console.log('No internet connection or npm installation is needed for this package.');
  if (openBrowser) {
    const program = process.platform === 'win32' ? 'cmd.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    const parameters = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
    const child = spawn(program, parameters, { stdio: 'ignore', windowsHide: true, detached: true });
    child.on('error', () => console.log('Open the address above manually in your browser.'));
    child.unref();
  }
});
process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
'''

WINDOWS = r'''@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node "%~dp0serve.mjs" %*
  goto :done
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 "%~dp0serve.py" %*
  goto :done
)
where python >nul 2>nul
if %errorlevel%==0 (
  python "%~dp0serve.py" %*
  goto :done
)
echo Node.js or Python 3 is required for this optional local launcher.
echo You can also serve the complete site folder with an approved HTTP server.
:done
pause
'''

POSIX = r'''#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then
  exec node ./serve.mjs "$@"
fi
if command -v python3 >/dev/null 2>&1; then
  exec python3 ./serve.py "$@"
fi
printf '%s\n' 'Node.js or Python 3 is required for this optional local launcher.' 'You can also serve the complete site folder with an approved HTTP server.'
exit 1
'''

README = """# QLearn scones: classroom-review candidate

This package contains the stylised low-poly lemonade-scone investigation and a
separate reusable milk demonstration. It is a candidate for review. It does not
certify educator acceptance, school-device performance or an authorised QLearn
delivery route.

## Open the simulation locally

Extract the complete archive first. The supplied launchers prefer your existing
Node.js installation and fall back to Python 3. They use only built-in modules:
no npm packages, extra installation or online assets are needed to run the review.

- Windows: run start-windows.cmd.
- macOS: run start-macos.command.
- Linux: run sh start-linux.sh.
- On any platform with Node.js: run node serve.mjs in this folder.

The launcher binds only to 127.0.0.1, opens the browser at
http://127.0.0.1:8765/, and stays running until you press Ctrl+C. If the port is
occupied, run node serve.mjs --port 8766. Add --no-browser to start the server
without opening a tab.

Python 3 remains an alternative: run python3 serve.py (Windows: py -3 serve.py).
Both servers accept --port and --no-browser. An existing approved HTTP server
can also serve the entire site/ directory. Do not rely on double-clicking
site/index.html: ES modules and local 3D assets must be served over HTTP.
No internet connection is needed for packaged assets.

## QLearn delivery

The deployable website is the complete site/ directory, including assets/ and
.vite/license.md. Preserve its relative paths and hidden licence directory.
The launchers are for local review, not for upload as executable QLearn content.
An educator must test an authorised QLearn route that can serve the complete
website and permits its JavaScript and WebGL. A successful local preview does
not establish those permissions.

## Review the candidate

Run the full workflow for 3, 10 and 20 kneads; compare predictions and qualitative
results. Pause or replay a cooking action without adding kneads; try half-speed
playback and all three crumb inspection views. Add optional prediction reasons
and model observations, keeping actual practical evidence separate. Print the
investigation notebook before closing or resetting the tab: notes are not saved
to an account. Check Science Vision, the original blank practical sheet, the
mystery and reset. Review full and reduced motion, keyboard/touch, narrow layouts
and fallback.
Sound starts off and is optional. Scientific and visual review and measurement
on representative student hardware remain separate acceptance checks.

## Contents and integrity

- site/: complete production website and locally bundled assets.
- site/.vite/license.md: generated third-party dependency licences.
- ASSET_REGISTER.md: project and third-party asset provenance.
- BUILD_PROVENANCE.json: source revision, source hashes, build settings and
  package status. A dirty-source flag means the source differs from its commit.
- MANIFEST.json: sizes and SHA-256 hashes of payload files.
- SHA256SUMS.txt: checksums for all payload files and the manifest, excluding
  this checksum file itself.

Checksums detect changed files; they are not a signature or acceptance decision.
The archive's SHA-256 is supplied beside the zip by the packaging tool. Keep
review observations associated with the source and content hashes in provenance.
"""


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def canonical_json(value: object) -> bytes:
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode("utf-8")


def git(*arguments: str) -> str:
    return subprocess.check_output(
        ["git", *arguments], cwd=ROOT, text=True, encoding="utf-8"
    ).strip()


def source_manifest() -> dict[str, str]:
    """Hash build inputs without including private absolute paths or git data."""
    paths = [
        ROOT / name for name in (
            "index.html", "milk-preview.html", "package.json",
            "package-lock.json", "vite.config.js", "tools/package_release.py",
            "docs/ASSET_REGISTER.md",
        )
    ]
    for directory in ("src", "public"):
        paths.extend(path for path in (ROOT / directory).rglob("*") if path.is_file())
    result = {}
    for path in sorted(set(paths)):
        if path.is_symlink():
            raise ValueError("Build inputs must not be symlinks: " + path.relative_to(ROOT).as_posix())
        if path.is_file():
            result[path.relative_to(ROOT).as_posix()] = sha256(path.read_bytes())
    return result


def zip_timestamp(epoch: int) -> tuple[int, int, int, int, int, int]:
    # ZIP timestamps are UTC here, limited to 1980–2107 and two-second precision.
    lower = int(datetime(1980, 1, 1, tzinfo=timezone.utc).timestamp())
    upper = int(datetime(2107, 12, 31, 23, 59, 58, tzinfo=timezone.utc).timestamp())
    stamp = datetime.fromtimestamp(max(lower, min(upper, epoch)), tz=timezone.utc)
    return (stamp.year, stamp.month, stamp.day, stamp.hour, stamp.minute, stamp.second // 2 * 2)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=ROOT / "release",
                        help="Archive destination (default: repository release/).")
    args = parser.parse_args()

    revision = git("rev-parse", "HEAD")
    epoch = int(os.environ.get("SOURCE_DATE_EPOCH", git("show", "-s", "--format=%ct", "HEAD")))
    before = source_manifest()
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        parser.error("npm is required to build the production website before packaging.")
    subprocess.run([npm, "run", "build"], cwd=ROOT, check=True)
    after = source_manifest()
    if after != before:
        raise RuntimeError("Source changed while building. Wait for edits to finish and run packaging again.")

    dist = ROOT / "dist"
    for name in ("index.html", "milk-preview.html", ".vite/license.md"):
        if not (dist / name).is_file():
            raise RuntimeError("Production build is missing required file: " + name)
    payload: dict[str, bytes] = {}
    for path in sorted(dist.rglob("*")):
        if path.is_symlink():
            raise ValueError("Build output must not contain symlinks.")
        if path.is_file():
            payload["site/" + path.relative_to(dist).as_posix()] = path.read_bytes()
    website_files = {
        name: {"bytes": len(data), "sha256": sha256(data)}
        for name, data in sorted(payload.items())
    }
    package_json = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    provenance = {
        "status": "classroom-review-candidate",
        "acceptance": {
            "educator": "not certified by this package",
            "representative_student_hardware": "not certified by this package",
            "authorised_qlearn_delivery": "not certified by this package",
        },
        "repository": "https://github.com/Hippo589/QLearn",
        "revision": revision,
        "source_worktree_dirty": bool(git("status", "--porcelain", "--untracked-files=normal")),
        "source_date_epoch": epoch,
        "timestamp_basis": "SOURCE_DATE_EPOCH override or source commit time; not test completion time",
        "source_sha256": sha256(canonical_json(after)),
        "source_files": after,
        "build": {
            "command": "npm run build",
            "dependencies": package_json.get("dependencies", {}),
            "dev_dependencies": package_json.get("devDependencies", {}),
            "website_bytes": sum(len(data) for data in payload.values()),
            "website_files_sha256": sha256(canonical_json(website_files)),
        },
        "packaging": {
            "tool": "tools/package_release.py",
            "python": platform.python_version(),
            "archive_timestamps": "fixed UTC timestamp, sorted paths, fixed permissions",
            "verification": "Integrity metadata only. Test outcomes are recorded separately.",
        },
    }
    payload.update({
        "README.md": README.encode("utf-8"),
        "serve.py": SERVER.encode("utf-8"),
        "serve.mjs": NODE_SERVER.encode("utf-8"),
        "start-windows.cmd": WINDOWS.replace("\n", "\r\n").encode("utf-8"),
        "start-macos.command": POSIX.encode("utf-8"),
        "start-linux.sh": POSIX.encode("utf-8"),
        "ASSET_REGISTER.md": (ROOT / "docs/ASSET_REGISTER.md").read_text(encoding="utf-8").replace(
            "](ANIMATION_ASSETS.md)",
            "](https://github.com/Hippo589/QLearn/blob/" + revision + "/docs/ANIMATION_ASSETS.md)",
        ).encode("utf-8"),
        "BUILD_PROVENANCE.json": canonical_json(provenance),
    })
    manifest = {
        "format": 1,
        "algorithm": "SHA-256",
        "excludes": ["MANIFEST.json", "SHA256SUMS.txt"],
        "files": [
            {"path": name, "bytes": len(data), "sha256": sha256(data)}
            for name, data in sorted(payload.items())
        ],
    }
    payload["MANIFEST.json"] = canonical_json(manifest)
    payload["SHA256SUMS.txt"] = "".join(
        sha256(data) + "  " + name + "\n" for name, data in sorted(payload.items())
    ).encode("utf-8")
    contents_hash = sha256(payload["SHA256SUMS.txt"])
    output = args.output_dir.resolve()
    output.mkdir(parents=True, exist_ok=True)
    archive = output / ("qlearn-scones-review-" + revision[:8] + "-" + contents_hash[:12] + ".zip")
    timestamp = zip_timestamp(epoch)
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as bundle:
        for name, data in sorted(payload.items()):
            info = zipfile.ZipInfo(ARCHIVE_ROOT + "/" + name, date_time=timestamp)
            info.create_system = 3
            info.compress_type = zipfile.ZIP_DEFLATED
            permissions = 0o755 if name in {"serve.py", "serve.mjs", "start-macos.command", "start-linux.sh"} else 0o644
            info.external_attr = (0o100000 | permissions) << 16
            bundle.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    archive_hash = sha256(archive.read_bytes())
    archive.with_suffix(archive.suffix + ".sha256").write_text(
        archive_hash + "  " + archive.name + "\n", encoding="utf-8"
    )
    uncompressed = sum(len(data) for data in payload.values())
    print("Classroom-review candidate: " + str(archive))
    print("Source revision: " + revision + (" (working changes included)" if provenance["source_worktree_dirty"] else ""))
    print("Payload: " + str(uncompressed) + " bytes; archive: " + str(archive.stat().st_size) + " bytes")
    print("SHA-256: " + archive_hash)
    print("25 MB uncompressed target: " + ("within target" if uncompressed < TARGET_BYTES else "exceeded; review required"))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, RuntimeError, subprocess.CalledProcessError) as error:
        print("Packaging failed: " + str(error), file=sys.stderr)
        raise SystemExit(1)
