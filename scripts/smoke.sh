#!/usr/bin/env bash
set -euo pipefail
exec python3 - "$@" <<'PY'
import json, os, sys, time, urllib.request, urllib.parse

if len(sys.argv) != 2 or urllib.parse.urlsplit(sys.argv[1]).scheme != 'https':
    sys.exit('Usage: bash scripts/smoke.sh https://your.domain')
base = sys.argv[1].rstrip('/')
headers = {'Content-Type': 'application/json'}

def request(path, body=None, timeout=10):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(base + path, data=data, headers=headers)
    return urllib.request.urlopen(req, timeout=timeout)

def post(path, body):
    with request('/api/v1/' + path, body) as response:
        return json.load(response)['data']

with request('/health') as response:
    if json.load(response).get('status') != 'ok':
        sys.exit('Health check failed')
auth = post('auth/login', {'email': os.getenv('SMOKE_EMAIL', 'teacher@demo.example'),
                           'password': os.getenv('SMOKE_PASSWORD', 'DemoTeacher!2026')})
if auth['user']['role'] != 'TEACHER':
    sys.exit('Expected a teacher')
headers['Authorization'] = 'Bearer ' + auth['accessToken']
room = post('classrooms', {'name': 'Smoke ' + time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime())})
print('Health and login OK; created classroom', room['id'])
session = post('agent/sessions', {'title': 'Smoke'})
path = '/api/v1/agent/sessions/' + session['id'] + '/messages'
start = time.monotonic()
first = None
count = 0
with request(path, {'content': 'Đếm từ 1 đến 30, cách nhau bằng dấu phẩy. Không gọi công cụ.'}, 5) as stream:
    if stream.headers.get_content_type() != 'text/event-stream':
        sys.exit('Expected text/event-stream')
    event = ''
    for line in stream:
        elapsed = time.monotonic() - start
        if elapsed > 60 or (first is None and elapsed > 5):
            sys.exit('SSE timeout')
        if line.startswith(b'event:'):
            event = line[6:].decode().strip()
        if not line.startswith(b'data:'):
            continue
        payload = json.loads(line[5:])
        if event == 'error':
            sys.exit('Agent error: ' + payload.get('code', 'unknown'))
        if event == 'text_delta' and payload.get('delta'):
            count += 1
            if first is None:
                first = elapsed
                print(f'First text delta: {first:.3f}s', flush=True)
        if event == 'done':
            if count < 2 or elapsed - first < 0.01:
                sys.exit('No incremental text observed; check buffering and provider streaming')
            print(f'PASS: {count} text deltas, done at {elapsed:.3f}s')
            break
    else:
        sys.exit('SSE ended without done')
PY
