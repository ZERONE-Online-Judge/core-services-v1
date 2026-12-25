#!/bin/sh
# Only Judge mounts this dedicated Unix socket. No TCP listener, including loopback.
cat > "$PGDATA/pg_hba.conf" <<'HBA'
local all        postgres      peer
local judge_logs judge_writer  trust
local all        all           reject
HBA
