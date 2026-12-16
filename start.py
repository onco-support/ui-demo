#!/usr/bin/env python3
"""Otwórz Onco Support w Electronie (Linux, Python 3). Domyślnie: zdalne demo HTTP, tylko dane syntetyczne."""
import argparse
import hashlib
import os
import platform
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
VERSION = '45.8.0'
# Pinned against the official Electron release's SHASUMS256.txt.
RELEASES = {
    'x86_64': ('x64', '3cd5f5ac6fceb1a79f4ec6c581ae533f254303836680a9a4144a1fafe889a9e3'),
    'aarch64': ('arm64', 'a210f761cc141ddf817c4990c67bbef1c159f4bccc7e4137e65511128738e1b0'),
}


def electron_binary():
    if sys.platform != 'linux' or platform.machine() not in RELEASES:
        raise SystemExit('Ta paczka jest przeznaczona dla Linuksa x64 lub ARM64.')
    arch, digest = RELEASES[platform.machine()]
    name = f'electron-v{VERSION}-linux-{arch}'
    cache = Path(os.environ.get('XDG_CACHE_HOME') or Path.home() / '.cache') / 'onco-support'
    target = cache / name
    binary = target / 'electron'
    if binary.is_file():
        return binary

    print('Pierwszy start: pobieram Electron i sprawdzam sumę SHA-256…', flush=True)
    cache.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        archive = Path(tmp) / 'electron.zip'
        url = f'https://github.com/electron/electron/releases/download/v{VERSION}/{name}.zip'
        with urlopen(url, timeout=90) as download, archive.open('wb') as output:
            shutil.copyfileobj(download, output)
        checksum = hashlib.sha256()
        with archive.open('rb') as source:
            for block in iter(lambda: source.read(1024 * 1024), b''):
                checksum.update(block)
        if checksum.hexdigest() != digest:
            raise SystemExit('Nieprawidłowa suma kontrolna Electrona. Przerwano instalację.')
        runtime = Path(tmp) / 'runtime'
        with zipfile.ZipFile(archive) as package:
            for entry in package.infolist():
                path = Path(package.extract(entry, runtime))
                if not entry.is_dir() and (entry.external_attr >> 16) & 0o111:
                    path.chmod(0o755)
        runtime.rename(target)
    return binary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    api = parser.add_mutually_exclusive_group()
    api.add_argument('port', nargs='?', type=int, help='Port lokalnego Uvicorna zamiast serwera demo, np. 8000')
    api.add_argument('--api', help='Adres serwera API bez ścieżki, np. https://api.example.org')
    args = parser.parse_args()
    if args.port is not None and not 1 <= args.port <= 65535:
        parser.error('Port API musi być w zakresie 1–65535.')
    if not all((ROOT / file).is_file() for file in ['desktop.cjs', 'index.html']) or not (ROOT / 'assets').is_dir():
        parser.error('Rozpakuj cały katalog razem z desktop.cjs, index.html i assets/.')
    if not (os.environ.get('DISPLAY') or os.environ.get('WAYLAND_DISPLAY')):
        parser.error('Uruchom start.py w sesji graficznej Linuksa.')
    if args.port is not None:
        os.environ['ONCO_API_URL'] = f'http://127.0.0.1:{args.port}'
    elif args.api:
        os.environ['ONCO_API_URL'] = args.api
    binary = electron_binary()
    os.execv(binary, [str(binary), str(ROOT / 'desktop.cjs')])


if __name__ == '__main__':
    try:
        main()
    except (OSError, zipfile.BadZipFile) as error:
        raise SystemExit(f'Nie udało się uruchomić Electrona: {error}') from None
