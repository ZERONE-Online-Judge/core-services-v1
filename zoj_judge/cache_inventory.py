"""Read-only admin views. Looking at an artifact must never renew its lease."""
from collections import Counter
import hashlib
import json
import re

from zoj_judge_formats.prepared import artifact_hash
from . import cold_cache, packed, storage

SCHEMA = """
CREATE TABLE IF NOT EXISTS prepared_labels (
    service TEXT NOT NULL, key TEXT NOT NULL, reference TEXT NOT NULL, title TEXT NOT NULL, project TEXT,
    PRIMARY KEY(service,key,reference),
    FOREIGN KEY(service,key) REFERENCES prepared_bundles(service,key) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS prepared_labels_ref ON prepared_labels(service,project);
CREATE INDEX IF NOT EXISTS prepared_inventory_order ON prepared_bundles(service,state,updated_at);
"""
PAGE_SIZE = 50


def label(db, service, key, reference="", title="", *, contest_title="", problem_code=""):
    if not key:
        return
    reference = str(reference or "")
    if not re.fullmatch(r"[a-zA-Z0-9._:-]{0,128}", reference):
        reference = ""
    title = " ".join(title.split())[:255] if isinstance(title, str) else ""
    if not (title or reference):
        return
    project = None
    if service == "problems":
        if reference.isdecimal():
            project = hashlib.sha256(("problems:" + reference).encode()).hexdigest()[:32]
        elif reference:
            # Snapshot project IDs are stable hashes of the public number.
            match = db.execute("""SELECT reference,title FROM prepared_labels
                WHERE service=? AND project=? LIMIT 1""", (service, reference)).fetchone()
            if match:
                project, reference, title = reference, match["reference"], match["title"]
    db.execute("""INSERT INTO prepared_labels(service,key,reference,title,project,contest_title,problem_code)
                  VALUES (?,?,?,?,?,?,?)
                  ON CONFLICT(service,key,reference) DO UPDATE SET
                    title=COALESCE(NULLIF(excluded.title,''),title),
                    contest_title=COALESCE(NULLIF(excluded.contest_title,''),contest_title),
                    problem_code=COALESCE(NULLIF(excluded.problem_code,''),problem_code)
                  WHERE (excluded.title<>'' AND title<>excluded.title)
                     OR (excluded.contest_title<>'' AND contest_title<>excluded.contest_title)
                     OR (excluded.problem_code<>'' AND problem_code<>excluded.problem_code)""",
               (service, key, reference, title, project, contest_title, problem_code))


def _summary(db, store, row, online):
    service, key = row["service"], row["key"]
    fields = "reference,title,contest_title,problem_code" if service == "contest" else "reference,title"
    labels = db.execute(f"""SELECT {fields} FROM prepared_labels WHERE service=? AND key=?
                           ORDER BY (title!='' AND reference!='') DESC, (title!='') DESC, reference LIMIT 5""",
                        (service, key)).fetchall()
    cold = db.execute("SELECT hash,size FROM prepared_cold WHERE service=? AND key=? AND confirmed=1", (service, key)).fetchone()
    cold_size = cold[1] if online and cold and cold_cache.archived(store, service, cold[0]) else None
    state, checker = row["state"], row["checker_state"]
    if state == "ready" and not storage.stored(store, service, row["hash"], row["size"]):
        state = "missing"
    if checker == "ready" and not storage.stored(store, row["owner"], row["compiled"], row["compiled_size"]):
        checker = "missing"
    return {
        "service": service, "key": key, "state": state, "updated_at": row["updated_at"],
        "protected_until": row["protected_until"] or None,
        "labels": [dict(item) for item in labels],
        "size": row["size"] if state == "ready" else None, "cold_size": cold_size,
        "checker_state": checker, "checker_name": row["name"], "checker_key": row["checker_key"],
        "checker_size": row["compiled_size"] if checker == "ready" else None,
    }


def inventory(store, *, service=None, view="ready", q="", page=1):
    conditions, args = [], []
    if service:
        conditions.append("b.service=?")
        args.append(service)
    if re.fullmatch(r"#?[0-9]{1,12}", q.strip()):
        conditions.append("""EXISTS(SELECT 1 FROM prepared_labels l WHERE l.service=b.service
                              AND l.key=b.key AND (l.reference=? OR (l.service='contest' AND instr(l.contest_title,?))))""")
        args.append(q.strip().lstrip("#"))
        args.append(q.strip().lstrip("#"))
    elif q.strip():
        term = q.strip().lower()
        conditions.append("""(instr(b.key,?) OR instr(b.checker_key,?) OR EXISTS(
            SELECT 1 FROM prepared_labels l WHERE l.service=b.service AND l.key=b.key
            AND (instr(lower(l.title),?) OR instr(lower(l.reference),?)
                 OR instr(lower(l.contest_title),?) OR lower(l.problem_code)=?))
            OR instr(lower(json_extract(c.spec,'$.source_name')),?))""")
        args.extend([term] * 7)
    where = " WHERE " + (" AND ".join(conditions) or "1")
    # Materialize only small metadata, never the multi-MiB assignment JSON.
    # Count a bundle once even when the HDD archive is also resident on SSD.
    # Unlinked compiler artifacts are usable until their own retention expires.
    hdd = cold_cache.status(store)
    available = "d.confirmed=1 AND archived(b.service,d.hash)" if hdd else "0"
    scope = f"""WITH catalog AS MATERIALIZED (
        SELECT b.service,b.key,b.state,b.updated_at,b.protected_until,b.size,b.hash,b.checker_key,
          c.service AS owner,c.state AS checker_state,c.hash AS compiled,c.size AS compiled_size,
          b.state='ready' AND present(b.service,b.hash,b.size) AS hot,
          COALESCE({available},0) AS cold
        FROM prepared_bundles b LEFT JOIN prepared_checkers c ON c.key=b.checker_key
        LEFT JOIN prepared_cold d ON d.service=b.service AND d.key=b.key
        {where}
    )"""
    checker_scope = """ FROM prepared_checkers c WHERE c.state='ready'
        AND present(c.service,c.hash,c.size)"""
    if conditions:
        checker_scope += " AND c.key IN (SELECT checker_key FROM catalog)"
    filters = {
        "all": "(hot OR cold)", "ready": "hot", "cold": "cold",
        "pending": "state IN ('pending','building')",
        "failed": """(state='failed' OR checker_state='failed'
                      OR (state='ready' AND NOT hot)
                      OR ((hot OR cold) AND checker_state='ready' AND NOT present(owner,compiled,compiled_size)))""",
        # Kept for clients querying historical evictions explicitly.
        "evicted": "state='evicted' AND NOT cold",
    }
    with store.connect() as db:
        db.execute("BEGIN")
        db.create_function("present", 3, lambda s, h, n: storage.stored(store, s, h, n))
        db.create_function("archived", 2, lambda s, h: cold_cache.archived(store, s, h))
        totals = ", ".join(f"COUNT(*) FILTER (WHERE {test}) AS '{name}'" for name, test in filters.items())
        counts = dict(db.execute(scope + f" SELECT {totals}, (SELECT COUNT(*) {checker_scope}) AS checker FROM catalog",
                                 args).fetchone())
        limit = (*args, PAGE_SIZE, (page - 1) * PAGE_SIZE)
        if view == "checker":
            rows = db.execute(scope + f""", linked AS (
                SELECT checker_key, COUNT(*) AS bundles FROM catalog
                WHERE hot OR cold GROUP BY checker_key
            ) SELECT c.key, c.service, c.updated_at, c.size,
                json_extract(c.spec,'$.source_name') AS checker_name,
                COALESCE((SELECT bundles FROM linked WHERE checker_key=c.key),0) AS bundle_count
                {checker_scope} ORDER BY c.updated_at DESC,c.key LIMIT ? OFFSET ?""", limit)
            items = [dict(row, checker_state="ready", checker_size=row["size"], checker_key=row["key"],
                          state="ready", labels=[]) for row in rows]
        else:
            rows = db.execute(scope + f""" SELECT catalog.*,
                (SELECT json_extract(spec,'$.source_name') FROM prepared_checkers WHERE key=catalog.checker_key) AS name
                FROM catalog WHERE {filters[view]}
                ORDER BY updated_at DESC, service, key LIMIT ? OFFSET ?""", limit)
            items = [_summary(db, store, row, hdd is not None) for row in rows]
        used = store.prepared.usage(db)
        return {"counts": counts, "total": counts[view], "page": page, "page_size": PAGE_SIZE,
                "shared": {"used": store.shared_usage(db, bundles=used), "limit": store.settings.shared_storage_bytes},
                "ssd": {"used": used, "limit": store.settings.prepared_cache_bytes}, "hdd": hdd,
                "items": items}


def details(store, service, key):
    from .store import JudgeError
    with store.connect() as db:
        db.execute("BEGIN")
        row = db.execute("SELECT assignment,hash,state,error FROM prepared_bundles WHERE service=? AND key=?",
                         (service, key)).fetchone()
        if row is None:
            raise JudgeError(404, "cache_record_missing")
        assignment = json.loads(row["assignment"])
        cases = assignment.get("testcases") or []
        groups = {field: [artifact_hash(case.get(field + "_url")) for case in cases]
                  for field in ("input", "output")}
        groups["resources"] = [artifact_hash(f.get("url")) for f in assignment.get("package_files") or []]
        hashes = set().union(*groups.values()) - {None}
        # Check actual files without invoking the normal touch-on-lookup cache.
        located = packed.locate(store, db, service, hashes)
        stored = {h: size for h, (size, _) in located.items()}
        if cold_cache.status(store):
            cold = db.execute("SELECT hash FROM prepared_cold WHERE service=? AND key=? AND confirmed=1",
                              (service, key)).fetchone()
            if cold and cold_cache.archived(store, service, cold[0]):
                stored.update((h, size) for h, size in db.execute(
                    "SELECT hash,size FROM bundle_members WHERE service=? AND archive=?", (service, cold[0]))
                    if h in hashes)
        files = {}
        for name, values in groups.items():
            counts = Counter(values)
            files[name] = {"total": len(values), "present": sum(n for h,n in counts.items() if h in stored),
                           "bytes": sum(stored.get(h, 0) for h in counts)}
        downloads = []
        if row["hash"]:
            downloads = [dict(item) for item in db.execute("""SELECT j.node_name,MAX(j.finished_at) AS at
                FROM prepared_downloads d JOIN jobs j ON j.core_id=d.core_id
                WHERE d.checksum=? AND j.service=? AND j.status='completed'
                AND json_extract(j.result,'$.ready')=1 GROUP BY j.node_name ORDER BY at DESC LIMIT 100""",
                (row["hash"], service))]
        # Never expose arbitrary storage paths or program diagnostics.
        failure = None
        if row["state"] == "failed":
            failure = {
                "OperationalError: database is locked": "db_busy",
                "OSError: insufficient bundle disk headroom": "disk_space",
                "ValueError: bundle exceeds reusable disk cache capacity": "bundle_limit",
                "ValueError: reusable disk cache is busy": "busy",
                "JudgeError: artifact_quota_exceeded": "quota",
                "JudgeError: artifact_storage_low": "disk_space",
            }.get(row["error"], "other")
        return {"files": files, "unique_bytes": sum(stored.values()), "downloads": downloads,
                "bundle_failure": failure}
