# ZOJ link previews

The edge reads precomputed tags for the requested host, public route and
supported tab. The catalogue uses anonymous responses only. Never add login
cookies, group invitation tokens or personal identifiers to its inputs.
The card server only accepts known image hashes for the matching host.
It refreshes every five minutes and expires tags and images after 15 minutes
without a successful refresh.

## Verify the renderer

With Python 3.12, Pillow 11.3 and fonts-noto-cjk installed, run
`python checks.py` from this directory. To regenerate the icons after
changing the Problems tier components, install that frontend's dependencies
and Python Playwright, then run
`python export_tiers.py /path/to/problems_frontend_v1 /path/to/chromium`.
Commit both atlas files together. Bump VERSION in catalog.py when changing
the renderer without changing the card data.

## Edge deployment

Use the front NPM host with the existing ZOJ outage configuration. Place the
Lua and conf files in NPM's /data/zoj-share and give UID 65534 write access
to its catalog subdirectory. Start the card service from the repository root
with `docker compose -f deploy/share/compose.yaml up -d --build`. Wait for
a healthy service and the first catalogue before enabling the filter.

Inside NPM, run `node /tmp/zoj-share.mjs check` from /app after copying
apply.mjs to that path. Use enable to install the includes and disable to
remove them before stopping the service. Run nginx -t after changes and
verify a public page, a tab URL and their JPEGs. Reload Nginx if changes to
the includes did not change the proxy host record.

The optional preview.py gallery takes a JSON array of public Card records
and a port. It uses live image URLs and includes a fictional group invitation
for layout review. Keep the gallery off the production proxy.
