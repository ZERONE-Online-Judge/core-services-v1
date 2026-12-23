# ZOJ NPM routing and availability

Proxy Host records in the NPM database own the routing. Do not add competing
`server` blocks to `http_top.conf`: they override the management UI and make its
Forward Host/Port misleading. Shared HTTP maps and local error assets are fine.

## Managed route inventory

The front NPM (`sdyserver`, `100.64.0.7`) groups ZOJ domains in Proxy Host 27 and
forwards HTTP to the Tailgate NPM at `100.64.0.6:80`. Keep certificate 16 and the
existing TLS settings. Tailgate also owns `10.10.10.10` on the service LAN.

| Tailgate host | Domains | Forward HTTP destination |
| --- | --- | --- |
| 17 | zoj.kr, www.zoj.kr | 10.10.10.101:8080 |
| 18 | contest.zoj.kr | 10.10.10.110:6001 |
| 16 | editor.zoj.kr | 10.10.10.118:8090 |
| 19 | admin.zoj.kr | 10.10.10.101:8081 |
| 20 | sso.zoj.kr | 10.10.10.101:8180 |
| 21 | problems.zoj.kr | 10.10.10.138:80 |

The old `judge.zerone01.kr` host 13 retains its Contest destination. The unused
public `judge.zoj.kr` domain stays a 404 Host; agents use the private Core ingress.

Service-specific routes, trusted gateway headers, internal API restrictions,
legacy redirects and large upload allowances live in each Proxy Host's Advanced
configuration. Primary proxy directives use `$server` and `$port` from the UI.
Never paste a hard-coded replacement upstream into a hidden virtual host.

## Local outage response

Install `unavailable.html` at `/data/zoj-outage/unavailable.html` in the front NPM
volume, readable by its workers. It needs no other server or external asset.
Load `maps.conf` at HTTP scope alongside the existing ZOJ client/trust maps.
Use `edge-advanced.conf` in the front ZOJ host's Advanced configuration. Keep the
existing gateway proof include and IP maps; never copy their secret into git.

On Tailgate, append `json-error.conf` to each ZOJ Proxy Host's existing Advanced
configuration. It only handles gateway-generated failures, preserving upstream
application error JSON. Do not replace the existing service routes or ACLs.

GET/HEAD HTML documents receive the local branded 503 page when the target
returns 502/503/504 or cannot connect/respond. Non-document requests preserve
application errors; API gateway failures return JSON 503. No POST is replayed.
The original browser URL remains intact. Both fallback types use `no-store` and
`Retry-After: 30`. Document read timeouts are 15s; API/upload timeouts remain 300s.
The internal static handler is not a public preview endpoint.

`apply.mjs` is the one-time NPM 2.17.1 maintenance installer. Copy this directory
to `/tmp/zoj-npm-outage` in the target NPM container and run it from `/app` with
`node /tmp/zoj-npm-outage/apply.mjs tailgate` first, then `edge` on the front NPM.
It checks the exact existing route IDs/destinations, backs up the database and
affected records/files, updates Advanced fields through NPM's models and renderer,
validates generated configuration, and records the change in NPM's audit log.
It refuses a second installation or unexpected routes. Backups are private under
`/data/backups/zoj-local-outage-*`; restore only affected records/files if needed.
An installation failure restores this invocation's changes automatically.

Back up `/data/database.sqlite`, affected Proxy Host records and custom config
before editing. Validate generated nginx configuration, switch one hop at a
time, and check all public service routes, protected APIs, upload limits,
certificate fingerprint and non-ZOJ records. NPM's normal renderer must own the
generated host files. Keep a rollback copy until every check passes.

Validation used isolated NPM 2.17.1 containers with no production volumes or
services: connection refusal, timeout, upstream 502/503/504, original error JSON,
HEAD, non-idempotent bodies, WebSocket 101 and an unrelated-domain control.
All 50 checks passed with the exact four configuration/HTML source files. The
deployed services were then checked through 16 public routes, browser HTML
requests, the hidden asset endpoint, the existing certificate and the 2 GiB
upload boundary. Production services were not stopped to simulate failures.

After installing routing, copy `tools/edge_static_compression.mjs` to the
front NPM container and run it from `/app` with Node. Use `check` first,
then `enable` to negotiate gzip for JavaScript, CSS and SVG on ZOJ host 27.
Use `disable` to remove only this block. It preserves NPM's HTML default
and the existing handling of API JSON, cookies, uploads and WebSockets.
Compare decoded assets against identity responses and check Vary.
