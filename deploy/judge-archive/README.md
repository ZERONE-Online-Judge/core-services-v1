# Judge log archive

Core keeps active jobs and seven days of completed jobs in SQLite. The archive
worker copies expired job logs to PostgreSQL on the HDD and replaces each hot
row with a small SQLite search key. Keep both databases when taking backups.
The PostgreSQL copy is the historical record, not a backup of the live queue.
The worker does not expire PostgreSQL rows or change the bundle cache limit.

## Initial installation

Use the existing Docker local volume `zoj-judge-hdd` on the Core host. Verify
its device and mount before creating a **sibling** of `bundles`. The archive
container should see only the `judge-logs-16` subdirectory. The private socket
volume is shared with the Judge service alone. Its mount grants the archive
reader/writer role, so do not mount it into other services. Superuser access
requires the PostgreSQL OS account. The database has no network interface.

Run from the directory containing this Compose file, with readable init
scripts (mode 0644). On an existing cluster the init scripts do not rerun.

```sh
docker volume inspect zoj-judge-hdd
docker exec zoj-judge-cold df -h /cold
docker exec -u 0 zoj-judge-cold mkdir -p -m 700 /cold/judge-logs-16
docker volume create --label com.docker.compose.project=zoj-sso \
  --label com.docker.compose.volume=judge-archive-socket zoj-sso_judge-archive-socket
docker compose up -d --wait
docker compose exec -T db df -h /var/lib/postgresql/data
docker compose exec -T -u postgres db psql -d judge_logs -c '\\dt'
```

Set the following values in the Core deployment environment before deploying
the Judge service. The production Compose project is `zoj-sso`.

```dotenv
JUDGE_ARCHIVE_SOCKET=/run/zoj-archive
JUDGE_TERMINAL_RETENTION_SECONDS=604800
JUDGE_ARCHIVE_LIMIT_BYTES=171798691840
JUDGE_ARCHIVE_RESERVE_BYTES=12884901888
```

## Monitoring and recovery

- Check `docker compose ps` and the Judge service logs for `Judge archive`.
  Count delayed items in SQLite with `SELECT count(*) FROM judge_archive_retry`.
- The health check publishes available HDD blocks every ten seconds. A stale
  reading, PostgreSQL outage, the 160 GiB database size threshold, or less
  than 12 GiB of HDD headroom stalls transfers. Originals remain on the SSD.
  Check SSD space during an extended outage. The database size check includes
  indexes. The reserve covers other users of the disk, including WAL.
- The worker retries automatically. A damaged result file is retried after
  15 minutes. Check the logged job ID before restoring any original file.
  After resizing the disk and filesystem, confirm free space with `df`.
- PostgreSQL commits before SQLite publishes the index. A retry verifies the
  archived fields and chunk hashes. SQLite only retires result files after
  its own transaction commits. The deletion guard stays in SQLite even when
  configuration is lost. Restore the socket setting to resume migration.
- Only authorized inspection reads access the captured output and private
  case references. Problem package ZIPs and submission sources stay with the
  source service. Keep those revisions when planning backups.
