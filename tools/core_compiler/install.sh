#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
toolchain=${TOOLCHAIN:-zoj-agent:interactive-003e2edcbb0f}
test "$(docker image inspect "$toolchain" --format '{{.Id}}')" = sha256:282ffe1b1c1e1ac19dab347d17031e0de7f4c2f214ba4a2af7d1b682e654940a
for target in compiler broker; do
    docker build --build-arg TOOLCHAIN="$toolchain" --target "$target" -t "zoj-core-$target:local" .
done
uid=$(docker exec zoj-sso-judge-1 id -u)
gid=$(docker exec zoj-sso-judge-1 id -g)
volume=$(docker inspect zoj-sso-judge-1 --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Name}}{{end}}{{end}}')
test -n "$volume"
docker exec zoj-sso-judge-1 mkdir -p -m 700 /data/checker-rpc
if docker inspect zoj-core-compiler-broker >/dev/null 2>&1; then
    docker stop -t 170 zoj-core-compiler-broker
    docker rm zoj-core-compiler-broker
fi
docker run -d --name zoj-core-compiler-broker --restart unless-stopped --init \
    --network none --read-only --user "$uid:$gid" --group-add "$(stat -c %g /var/run/docker.sock)" \
    --cap-drop ALL --security-opt no-new-privileges --pids-limit 256 --memory 512m --cpus 1 \
    --mount "type=volume,source=$volume,target=/rpc,volume-subpath=checker-rpc" \
    --volume /var/run/docker.sock:/var/run/docker.sock:ro --volume /usr/bin/docker:/usr/bin/docker:ro \
    --tmpfs /tmp:nosuid,nodev,noexec,size=32m --env HOME=/tmp \
    --env COMPILER_IMAGE="$(docker image inspect zoj-core-compiler:local --format '{{.Id}}')" zoj-core-broker:local
