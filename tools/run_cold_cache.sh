#!/usr/bin/env bash
# Only use a Zstandard-aware worker after migration. A legacy reader cannot
# serve compressed files. Core itself still receives the original ZIP bytes.
# Start the optional archive worker on the Core host. Never create or
# format the backing volume. Restarting Core does not depend on this disk.
set -euo pipefail
judge=zoj-sso-judge-1
worker=zoj-judge-cold
volume=zoj-judge-hdd
hot=$(docker inspect "$judge" --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
image=$(docker inspect "$judge" --format '{{.Image}}')
[[ -n "$hot" ]]
[[ $(docker volume inspect "$volume" --format '{{.Options.type}}') == ext4 ]]
[[ $(docker volume inspect "$volume" --format '{{.Options.device}}') == /dev/disk/by-id/* ]]
docker exec "$judge" python -B -c 'from zoj_judge.cold_cache import serve, zstd'
docker exec "$judge" mkdir -p -m 700 /data/artifacts/cold-bridge
if docker container inspect "$worker" >/dev/null 2>&1; then
    echo "Worker already installed. Check its status before replacing it." >&2
    exit 1
fi
docker run -d --name "$worker" --restart unless-stopped --log-driver local \
    --mount "type=volume,source=$hot,destination=/bridge,volume-subpath=artifacts/cold-bridge,volume-nocopy" \
    --mount "type=volume,source=$volume,destination=/cold,volume-nocopy" \
    --user 100:101 --read-only --cap-drop ALL --security-opt no-new-privileges:true \
    --network none --memory 256m --cpus 0.5 --pids-limit 32 \
    --entrypoint python "$image" -B -m zoj_judge.cold_cache
