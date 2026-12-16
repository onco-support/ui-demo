"""Run ui-demo and an unmodified branch-24 checkout on the same loopback origin."""
import argparse
import os
import sys
from pathlib import Path

import uvicorn
from starlette.responses import FileResponse, Response
from starlette.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('repo', type=Path, help='Path to the onco-support checkout')
    parser.add_argument('--data', type=Path, default=ROOT / '.local-demo')
    parser.add_argument('--port', type=int, default=8014)
    args = parser.parse_args()
    backend = args.repo.resolve() / 'backend'
    if not (backend / 'api/app/main.py').is_file():
        parser.error('Nie znaleziono backend/api/app/main.py w podanym repozytorium.')
    data = args.data.resolve()
    data.mkdir(parents=True, exist_ok=True)
    os.chdir(data)  # Branch 24 resolves the SQLite file relative to the working directory.
    sys.path[:0] = [str(backend / 'api'), str(backend)]
    from app.main import app as api
    assets = StaticFiles(directory=ROOT / 'assets')

    async def serve(scope, receive, send):
        if scope['type'] == 'http':
            headers = dict(scope['headers'])
            host = f'127.0.0.1:{args.port}'.encode()
            origin = headers.get(b'origin')
            if (headers.get(b'host') != host or b'forwarded' in headers or
                    b'x-forwarded-for' in headers or b'x-forwarded-host' in headers or
                    (origin and origin != b'http://' + host) or
                    headers.get(b'sec-fetch-site') not in (None, b'none', b'same-origin')):
                return await Response(status_code=403)(scope, receive, send)
        path = scope.get('path', '')
        if scope['type'] == 'http' and path == '/':
            return await FileResponse(ROOT / 'index.html', headers={'Cache-Control': 'no-store'})(scope, receive, send)
        if scope['type'] == 'http' and path.startswith('/assets/'):
            return await assets({**scope, 'path': path[7:]}, receive, send)
        return await api(scope, receive, send)

    print('SQLite:', data / 'onco_database.db', flush=True)
    uvicorn.run(serve, host='127.0.0.1', port=args.port, access_log=False)


if __name__ == '__main__':
    main()
