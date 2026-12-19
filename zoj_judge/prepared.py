"""Shared checker builds and bounded disk bundles, outside participant timing."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import stat
import tempfile
import time
from uuid import uuid4
import zipfile

from zoj_judge_formats.catalog import CATALOG_ID, CATALOG_DIGEST, CATALOG_CAPABILITY, runtime_profile_id
from zoj_judge_formats.prepared import (CHECKER_PROTOCOL, BUNDLE_PROTOCOL, CHECKER_FORMAT,
    BUNDLE_FORMAT, MAX_MEMBER, MAX_CHECKER_BYTES, MAX_BUNDLE_BYTES, MAX_MANIFEST,
    MAX_ENTRIES, HASH, artifact_hash, canonical, identity, checker_spec, bundle_spec)
from zoj_judge_formats.zip_safety import preflight_zip

from . import cache_inventory, cache_timing, cold_cache, history, packed, storage
from .standard_checkers import execution_assignment
from .diagnostics import record_bundle, restore_bundle_evidence

CHUNK = 1024**2
SCHEMA = '''
CREATE TABLE IF NOT EXISTS prepared_checkers (
 key TEXT PRIMARY KEY, spec TEXT NOT NULL, service TEXT NOT NULL,
 job_id TEXT NOT NULL, state TEXT NOT NULL, hash TEXT, size INTEGER,
 error TEXT, created_at REAL NOT NULL, updated_at REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS prepared_bundles (
 service TEXT NOT NULL, key TEXT NOT NULL, assignment TEXT NOT NULL,
 checker_key TEXT, state TEXT NOT NULL, hash TEXT, size INTEGER,
 error TEXT, created_at REAL NOT NULL, updated_at REAL NOT NULL,
 proactive INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(service,key)
);
CREATE INDEX IF NOT EXISTS prepared_checker_files ON prepared_checkers(service,hash) WHERE state='ready';
CREATE INDEX IF NOT EXISTS prepared_checker_hash ON prepared_checkers(hash,key) WHERE state='ready';
CREATE INDEX IF NOT EXISTS prepared_checker_job ON prepared_checkers(job_id);
CREATE INDEX IF NOT EXISTS prepared_ready_sizes ON prepared_bundles(service,hash,size) WHERE state='ready';
DROP INDEX IF EXISTS prepared_bundle_files;
CREATE INDEX IF NOT EXISTS prepared_bundle_checker ON prepared_bundles(checker_key,service,state);
CREATE INDEX IF NOT EXISTS prepared_bundle_expiry ON prepared_bundles(updated_at);
CREATE INDEX IF NOT EXISTS prepared_bundle_work ON prepared_bundles(state,created_at);
CREATE TABLE IF NOT EXISTS prepared_dependencies (
 core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
 service TEXT NOT NULL, checker_key TEXT, bundle_key TEXT
);
CREATE INDEX IF NOT EXISTS prepared_dependencies_checker ON prepared_dependencies(checker_key);
CREATE INDEX IF NOT EXISTS prepared_dependencies_bundle ON prepared_dependencies(service, bundle_key, core_id);
CREATE TABLE IF NOT EXISTS prepared_downloads (
 core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
 checksum TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS prepared_download_hash ON prepared_downloads(checksum);
CREATE TABLE IF NOT EXISTS prepared_targets (
 core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
 node_id TEXT NOT NULL REFERENCES nodes(id)
);
'''


class Prepared:
    def __init__(self, store):
        self.store = store
    def initialize(self):
        with self.store.connect(write=True) as db:
            db.executescript(SCHEMA + cache_inventory.SCHEMA + cold_cache.SCHEMA)
            columns = {r["name"] for r in db.execute("PRAGMA table_info(prepared_bundles)")}
            if "protected_until" not in columns:
                db.execute("ALTER TABLE prepared_bundles ADD COLUMN protected_until REAL NOT NULL DEFAULT 0")
            if "last_used_at" not in columns:
                db.execute("ALTER TABLE prepared_bundles ADD COLUMN last_used_at REAL")
                db.execute("""UPDATE prepared_bundles SET last_used_at=updated_at WHERE EXISTS
                  (SELECT 1 FROM prepared_dependencies d WHERE d.service=prepared_bundles.service
                   AND d.bundle_key=prepared_bundles.key)""")
            # Cover lookups by content, including unleased rows and shared
            # archives. Avoid rescanning all service assignments per eviction.
            db.execute("""CREATE INDEX IF NOT EXISTS prepared_bundle_retention
                ON prepared_bundles(service,hash,state,protected_until,last_used_at,proactive,key)
                WHERE hash IS NOT NULL""")
            label_columns = {r["name"] for r in db.execute("PRAGMA table_info(prepared_labels)")}
            for column in ("contest_title", "problem_code"):
                if column not in label_columns:
                    db.execute(f"ALTER TABLE prepared_labels ADD COLUMN {column} TEXT NOT NULL DEFAULT ''")
            db.executescript(packed.BUILD_SCHEMA + cold_cache.CLEANUP + cache_timing.SCHEMA)
            db.execute("""INSERT OR IGNORE INTO judge_cache_wait(core_id,started_at)
                SELECT j.core_id,j.created_at FROM jobs j JOIN judge_cache_gate g ON g.core_id=j.core_id
                WHERE j.status='waiting' AND j.first_assigned_at IS NULL AND g.blocked""")
            restore_bundle_evidence(db)
            # The Compose deployment has one coordinator. Its previous
            # producer has exited before this lifespan accepts requests.
            db.execute("UPDATE prepared_bundles SET state='pending' WHERE state='building'")
        for path in (self.store.settings.artifact_dir/'incoming').glob('prepared-bundle-*'):
            path.unlink(missing_ok=True)

    def internal_job(self, db, service, assignment, capabilities, *, target=None):
        core_id = uuid4().hex
        now = time.time()
        job_id = 'zoj-internal-'+core_id
        db.execute('''INSERT INTO jobs(core_id,service,id,fingerprint,assignment,capabilities,queue,kind,
            catalog_id,catalog_digest,runtime_profile_id,created_at,updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)''',
            (core_id,service,job_id,identity(assignment),canonical(assignment),canonical(capabilities),'bulk',
             assignment['task_type'],CATALOG_ID,CATALOG_DIGEST,assignment['runtime_profile_id'],now,now))
        packed.pin(self.store, db, service, core_id, self.hashes(assignment))
        if target:
            db.execute('INSERT INTO prepared_targets(core_id,node_id) VALUES(?,?)', (core_id,target))
        return core_id

    @staticmethod
    def hashes(assignment):
        values = set()
        def walk(value):
            if isinstance(value,dict):
                for key,item in value.items():
                    if key in {'url','input_url','output_url','bundle_url'} and isinstance(item,str) and item.startswith('artifact://'):
                        checksum = artifact_hash(item)
                        if checksum: values.add(checksum)
                    else: walk(item)
            elif isinstance(value,list):
                for item in value:walk(item)
        walk(assignment)
        return sorted(values)

    def register(self, db, service, assignment, *, retry=False, distribute=True):
        if not self.store.settings.prepared_artifacts_enabled or assignment.get('task_type') or assignment.get('reference_output'):
            return None,None
        requested = not retry
        try:
            spec = checker_spec(assignment)
        except (ValueError, TypeError, KeyError):
            # Older packages still use the existing source-checker path.
            spec = None
        now = time.time()
        checker_key = identity(spec) if spec else None
        if spec:
            existing = db.execute('SELECT * FROM prepared_checkers WHERE key=?',(checker_key,)).fetchone()
            relocated=False
            if existing and existing['state']=='pending'and existing['service']!=service:
                previous=db.execute('SELECT status FROM jobs WHERE core_id=?',(existing['job_id'],)).fetchone()
                paused=dict(db.execute('SELECT service,paused FROM queues'))
                relocated=bool(previous and previous['status']=='waiting'and paused[existing['service']]and not paused[service])
                if relocated:
                    db.execute("UPDATE jobs SET status='cancelled',finished_at=?,updated_at=?,assignment='{}' WHERE core_id=?",
                        (now,now,existing['job_id']))
                    db.execute('DELETE FROM job_artifacts WHERE core_id=?',(existing['job_id'],))
            if not existing or retry and existing['state']=='failed' or relocated:
                packages = [f for f in assignment.get('package_files',[]) if f.get('role')=='package-resource']
                packages += [next(f for f in reversed(assignment['package_files']) if f.get('role')=='checker')]
                if any(not str(f.get('url','')).startswith('artifact://') for f in packages):
                    return None,None
                build = {'catalog_id':CATALOG_ID,'catalog_digest':CATALOG_DIGEST,
                    'runtime_profile_id':runtime_profile_id(spec['language']), 'task_type':CHECKER_PROTOCOL,
                    'checker_build_key':checker_key,'package_files':packages,
                    'submission':{'submission_id':checker_key,'submission_kind':'checker_build',
                                  'language':spec['language'],'source_code':''}}
                job = self.internal_job(db,service,build,[CATALOG_CAPABILITY,CHECKER_PROTOCOL])
                if service == "contest":
                    history.remember(db, job, {"problem": assignment.get("problem")}, None, service=service)
                db.execute('''INSERT INTO prepared_checkers(key,spec,service,job_id,state,created_at,updated_at) VALUES(?,?,?,?,?,?,?)
                    ON CONFLICT(key) DO UPDATE SET spec=excluded.spec,service=excluded.service,job_id=excluded.job_id,
                    state='pending',hash=NULL,size=NULL,error=NULL,updated_at=excluded.updated_at''',
                           (checker_key,canonical(spec),service,job,'pending',now,now))
                if existing:
                    # A bundle built after a failed compilation lacks the
                    # checker package. Regenerate it after a successful retry.
                    db.execute("UPDATE prepared_bundles SET state='pending',error=NULL WHERE checker_key=? AND state='ready'",(checker_key,))
            else:
                db.execute('UPDATE prepared_checkers SET updated_at=? WHERE key=?',(now,checker_key))
        original = {k:v for k,v in assignment.items() if k not in {'compiled_checker','disk_bundle','bundle_url'}}
        # Do not persist a participant's source in the reusable bundle catalog.
        original['submission']={'submission_id':'prepared','submission_kind':'bundle_warm','language':'cpp17','source_code':''}
        original['runtime_profile_id']=runtime_profile_id('cpp17')
        key = identity(bundle_spec(original,checker_key))
        # Only explicit Contest preparations distribute files ahead of use.
        # On-demand re-creation after eviction is not a new prewarm request.
        proactive = int(retry and distribute and service == "contest" and bool(original.get("testcases")))
        if self.hashes(original):
            # Check the actual SSD file on demand. Failed attempts cool down
            # even under steady traffic instead of blocking every submission.
            previous = db.execute("""SELECT state,hash,size,updated_at,error FROM prepared_bundles
                                   WHERE service=? AND key=?""", (service, key)).fetchone()
            if previous and previous["state"] == "ready":
                if not storage.stored(self.store, service, previous["hash"], previous["size"]):
                    db.execute("""UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL
                                  WHERE service=? AND key=?""", (service, key))
            if previous and previous["state"] == "failed" and previous["updated_at"] <= now - 300:
                if "exceeds disk capacity" not in (previous["error"] or ""):
                    retry = True
            db.execute('''INSERT INTO prepared_bundles(service,key,assignment,checker_key,state,created_at,updated_at,proactive)
                VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(service,key) DO UPDATE SET
                updated_at=CASE WHEN prepared_bundles.state='failed' THEN prepared_bundles.updated_at ELSE excluded.updated_at END,
                proactive=CASE WHEN prepared_bundles.state IN ('pending','building','ready') THEN MAX(proactive,excluded.proactive)
                ELSE excluded.proactive END''',
                (service,key,canonical(original),checker_key,'pending',now,now,proactive))
            db.execute("UPDATE prepared_bundles SET state='pending',error=NULL WHERE service=? AND key=? AND state='evicted'",(service,key))
            if retry:
                db.execute("UPDATE prepared_bundles SET state='pending',error=NULL,updated_at=? WHERE service=? AND key=? AND state='failed'",(now,service,key))
        else:
            key = None
        if key and db.execute("""SELECT 1 FROM prepared_bundles WHERE service=? AND key=?
                               AND state='pending'""", (service, key)).fetchone():
            packed.reserve_build(self.store, db, service, key, self.hashes(original))
        if key and requested:
            db.execute("UPDATE prepared_bundles SET last_used_at=? WHERE service=? AND key=?", (now,service,key))
        problem = assignment.get("problem")
        if key and isinstance(problem, dict):
            metadata = history.contest_metadata(problem) if service == "contest" else {}
            cache_inventory.label(db, service, key, problem.get("problem_id"),
                                  metadata.pop("problem_title", ""), **metadata)
        return checker_key,key

    def warm(self, service, assignment, *, distribute=True, title="", protect_until=None):
        from .store import JudgeError
        hashes = self.hashes(assignment)
        if len(self.store.cached_artifacts(service, hashes)) != len(hashes):
            raise JudgeError(409, 'artifact_missing')
        if self.store.settings.prepared_artifacts_enabled:
            assignment = execution_assignment(service, assignment)
        with self.store.connect(write=True) as db:
            checker,key = self.register(db,service,assignment,retry=True,distribute=distribute)
            if key and service == 'contest' and protect_until:
                db.execute("UPDATE prepared_bundles SET protected_until=MAX(protected_until,?) WHERE service=? AND key=?",
                           (protect_until,service,key))
                hot = db.execute("SELECT hash,protected_until FROM prepared_bundles WHERE service=? AND key=?", (service,key)).fetchone()
                if hot["hash"]:
                    cold_cache.pin(self.store,service,hot["hash"],hot["protected_until"])
            if title:
                cache_inventory.label(db, service, key, title=title)
            if service == 'contest' and key and distribute and assignment.get('testcases'):
                # A scheduled contest may have a ready bundle from earlier authoring.
                row = db.execute("""SELECT assignment,hash,size FROM prepared_bundles
                    WHERE service='contest' AND key=? AND state='ready'""", (key,)).fetchone()
                if row and self.store.artifact_path(service, row['hash']).is_file():
                    cached = json.loads(row['assignment'])
                    compiled = db.execute("SELECT hash,size FROM prepared_checkers WHERE key=? AND state='ready'",
                                          (checker,)).fetchone()
                    if compiled:
                        cached['compiled_checker'] = {'key':checker, 'sha256':compiled['hash'],
                            'size':compiled['size'], 'url':'artifact://'+compiled['hash']}
                    self.distribute(db, cached, row['hash'], row['size'])
        return self.status(service,key,checker)

    def status(self, service, key, checker=None):
        with self.store.connect() as db:
            row=db.execute('SELECT * FROM prepared_bundles WHERE service=? AND key=?',(service,key)).fetchone() if key else None
            checker=checker or (row['checker_key'] if row else None)
            built=db.execute('SELECT state,error FROM prepared_checkers WHERE key=?',(checker,)).fetchone() if checker else None
        return {'enabled':self.store.settings.prepared_artifacts_enabled,'key':key,'state':row['state'] if row else 'not_required',
            'checker_key':checker,'checker_state':built['state'] if built else 'not_required',
            'size':row['size'] if row else None,'error':row['error'] if row else None,
            'format':BUNDLE_FORMAT}

    def attach(self, db, row, assignment):
        dependency=db.execute('SELECT * FROM prepared_dependencies WHERE core_id=?',(row['core_id'],)).fetchone()
        if not dependency:
            return assignment
        checker=db.execute('SELECT * FROM prepared_checkers WHERE key=?',(dependency['checker_key'],)).fetchone()
        if checker and checker['state']=='ready':
            path=self.store.artifact_path(row['service'],checker['hash'])
            if path.is_file():
                assignment['compiled_checker']={'key':checker['key'],'sha256':checker['hash'],'size':checker['size'],
                                               'url':'artifact://'+checker['hash']}
        bundle=db.execute('SELECT * FROM prepared_bundles WHERE service=? AND key=?',
                          (row['service'],dependency['bundle_key'])).fetchone()
        if bundle and bundle['state']=='ready' and self.store.artifact_path(row['service'],bundle['hash']).is_file():
            assignment.pop('bundle_url',None)
            assignment['disk_bundle']={'format':BUNDLE_FORMAT,'sha256':bundle['hash'],'size':bundle['size'],
                                       'url':'artifact://'+bundle['hash']}
            now = time.time()
            db.execute("UPDATE prepared_bundles SET updated_at=?,last_used_at=? WHERE service=? AND key=?",
                       (now, now, row['service'], dependency['bundle_key']))
            cold_cache.touch(self.store, row['service'], bundle['hash'])
        packed.pin(self.store, db, row['service'], row['core_id'], self.hashes(assignment))
        return assignment

    def complete_checker(self, core_id, secret, lease, *, path=None, size=None, checksum=None, error=None):
        from .store import JudgeError, digest, dump
        with self.store.connect() as db:
            job=self.store.leased(db,core_id,secret,lease,finished=True)
            if job['kind']!=CHECKER_PROTOCOL:raise JudgeError(409,'job_kind_conflict')
            build=db.execute('SELECT * FROM prepared_checkers WHERE job_id=?',(core_id,)).fetchone()
            if not build:raise JudgeError(409,'checker_build_missing')
            service=job['service']
        if path is not None:
            from zoj_judge_formats.prepared import checker_manifest
            checker_manifest(path,json.loads(build['spec']))
            with path.open('rb') as source:
                preflight_zip(source,max_entries=MAX_ENTRIES+1,max_directory_bytes=(MAX_ENTRIES+1)*1024)
            with zipfile.ZipFile(path) as archive:
                if archive.getinfo('manifest.json').file_size>MAX_MANIFEST:raise JudgeError(422,'checker_manifest_invalid')
                manifest=json.loads(archive.read('manifest.json'))
                if manifest.get('key')!=build['key'] or canonical(manifest.get('spec'))!=build['spec'] or manifest.get('format')!=CHECKER_FORMAT:
                    raise JudgeError(422,'checker_build_identity_invalid')
                members=archive.infolist()
                if sum(i.file_size for i in members)>MAX_CHECKER_BYTES or any(i.file_size>MAX_MEMBER for i in members):
                    raise JudgeError(413,'checker_package_too_large')
            self.store.store_artifact(service,checksum,path,size,replace=True)
        value={'key':build['key'],'sha256':checksum,'size':size} if path else None
        fingerprint=digest(dump({'result':value,'error':error}))
        with self.store.connect(write=True) as db:
            job=self.store.leased(db,core_id,secret,lease,finished=True)
            if job['result_fingerprint']:
                if job['result_fingerprint']!=fingerprint:raise JudgeError(409,'lease_conflict')
                return {'accepted':True}
            now=time.time()
            db.execute('''UPDATE jobs SET status=?,result=?,result_fingerprint=?,error=?,assignment='{}',
                lease_until=NULL,finished_at=?,updated_at=? WHERE core_id=?''',
                ('failed' if error else 'completed',dump(value) if value else None,fingerprint,error,now,now,core_id))
            db.execute('UPDATE prepared_checkers SET state=?,hash=?,size=?,error=?,updated_at=? WHERE job_id=?',
                       ('failed' if error else 'ready',checksum,size,error,now,core_id))
            db.execute('DELETE FROM job_artifacts WHERE core_id=?',(core_id,))
        return {'accepted':True}

    def _copy_checker(self, service, checker):
        if checker['service']==service:
            return
        try:
            self.store.artifact_exists(service,checker['hash'])
            return
        except Exception:
            pass
        source=self.store.artifact_path(checker['service'],checker['hash'])
        fd,name=tempfile.mkstemp(prefix='checker-copy-',dir=self.store.settings.artifact_dir/'incoming')
        try:
            with os.fdopen(fd,'wb') as out,source.open('rb') as incoming:
                shutil.copyfileobj(incoming,out,CHUNK)
            self.store.store_artifact(service,checker['hash'],Path(name),checker['size'])
        finally:
            Path(name).unlink(missing_ok=True)

    def protect(self, key, until):
        """Renew the contest lease and flag missing files for the schedule worker."""
        with self.store.connect(write=True) as db:
            row = db.execute("""SELECT b.state,b.hash,b.size,b.updated_at,b.checker_key,b.protected_until,
                       c.state checker_state,c.hash compiled,c.size compiled_size,c.service owner
                       FROM prepared_bundles b LEFT JOIN prepared_checkers c ON c.key=b.checker_key
                       WHERE b.service='contest' AND b.key=?""", (key,)).fetchone()
            if not row:
                return {"healthy": False, "state": "missing"}
            until = max(until, row["protected_until"])
            db.execute("""UPDATE prepared_bundles SET protected_until=?
                WHERE service='contest' AND key=? AND protected_until<?""", (until, key, until))
            if row["hash"]:
                cold_cache.pin(self.store, "contest", row["hash"], until)
        if row["state"] in ("pending", "building"):
            return {"healthy": time.time() - row["updated_at"] < 1800, "state": row["state"]}
        # Hash only once per file identity and never under the queue write lock.
        checker_ok = not row["checker_key"] or (
            row["checker_state"] == "ready" and storage.verified(self.store, row["owner"], row["compiled"], row["compiled_size"]))
        hot = row["state"] == "ready" and storage.verified(self.store, "contest", row["hash"], row["size"])
        if not hot or not checker_ok:
            with self.store.connect(write=True) as db:
                if not checker_ok and row["checker_state"] == "ready":
                    db.execute("""UPDATE prepared_checkers SET state='failed',error='checker_missing'
                        WHERE key=? AND hash=? AND state='ready'""", (row["checker_key"], row["compiled"]))
                if not hot and row["state"] == "ready":
                    db.execute("""UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL
                        WHERE service='contest' AND key=? AND hash=?""", (key, row["hash"]))
                    db.execute("DELETE FROM bundle_members WHERE service='contest' AND archive=? AND NOT EXISTS (SELECT 1 FROM prepared_cold WHERE service='contest' AND hash=?)",
                               (row["hash"], row["hash"]))
            if not hot and checker_ok:
                with self.store.connect() as db:
                    cold = db.execute("SELECT hash FROM prepared_cold WHERE service='contest' AND key=?", (key,)).fetchone()
                if cold:
                    cold_cache.pin(self.store, "contest", cold[0], until)
                    cold_cache.promote(self.store, "contest", (), exact=cold[0])
                    with self.store.connect() as db:
                        current = db.execute("SELECT state,hash,size FROM prepared_bundles WHERE service='contest' AND key=?", (key,)).fetchone()
                    if current and current["state"] == "ready" and storage.verified(self.store, "contest", current["hash"], current["size"]):
                        return {"healthy": True, "state": "ready", "protected_until": until}
        elif cold_cache.status(self.store) and not cold_cache.archived(self.store, "contest", row["hash"]):
            enqueue = cold_cache.handoff(self.store)
            if enqueue:
                with self.store.connect(write=True) as db:
                    enqueue(db, "contest", row["hash"], row["size"])
        return {"healthy": hot and checker_ok, "state": row["state"], "protected_until": until}

    def demote(self, db, service, h):
        """Release only a complete, unleased file. Keys may share one archive."""
        if db.execute("""SELECT 1 FROM prepared_bundles b WHERE b.service=? AND b.hash=? AND (
                b.protected_until>? OR EXISTS(SELECT 1 FROM prepared_dependencies d JOIN jobs j
                 ON j.core_id=d.core_id WHERE d.service=b.service AND d.bundle_key=b.key
                 AND j.status IN ('waiting','preparing','judging','running')))
              UNION ALL SELECT 1 FROM job_artifacts WHERE service=? AND hash=?
              UNION ALL SELECT 1 FROM packed_job_files WHERE service=? AND archive=?
              UNION ALL SELECT 1 FROM bundle_build_files WHERE service=? AND backing=?
              UNION ALL SELECT 1 FROM prepared_checkers WHERE service=? AND hash=? AND state='ready'
              LIMIT 1""", (service, h, time.time(), service,h, service,h, service,h, service,h)).fetchone():
            return False
        changed = db.execute("""UPDATE prepared_bundles SET state='evicted',hash=NULL,size=NULL
            WHERE service=? AND hash=? AND state='ready'""", (service, h)).rowcount
        if changed:
            db.execute("DELETE FROM artifacts WHERE service=? AND hash=?", (service, h))
        return bool(changed)

    @staticmethod
    def usage(db, service=None):
        """Physical SSD bytes, counting shared keys for one archive only once."""
        scope = " AND service=?" if service else ""
        return db.execute("""SELECT COALESCE(SUM(size),0) FROM (
            SELECT service,hash,MAX(size) size FROM prepared_bundles
            WHERE state='ready'""" + scope + " GROUP BY service,hash)",
            (service,) if service else ()).fetchone()[0]

    def make_room(self, db, amount, *, service=None, checksum=None, disk_shortage=0):
        """Select a global LRU prefix. Service quotas apply only to non-bundle files."""
        limit = self.store.settings.prepared_cache_bytes
        if amount > limit:
            raise ValueError('bundle exceeds reusable disk cache capacity')
        if amount and checksum and db.execute("""SELECT 1 FROM prepared_bundles WHERE
                service=? AND hash=? AND state='ready'""", (service, checksum)).fetchone():
            amount = 0
        needed = disk_shortage
        if amount:
            needed = max(needed, self.usage(db) + amount - limit)
        if needed <= 0:
            return False
        rows = db.execute("""SELECT b.service,b.hash,MAX(b.size) size,MAX(COALESCE(b.last_used_at,b.updated_at)) touched
            FROM prepared_bundles b WHERE b.state='ready'
              AND NOT (b.service IS ? AND b.hash IS ?)
              AND NOT EXISTS (SELECT 1 FROM job_artifacts a WHERE a.service=b.service AND a.hash=b.hash)
              AND NOT EXISTS (SELECT 1 FROM bundle_build_files f WHERE f.service=b.service AND f.backing=b.hash)
              AND NOT EXISTS (SELECT 1 FROM packed_job_files f WHERE f.service=b.service AND f.archive=b.hash)
              AND NOT EXISTS (SELECT 1 FROM prepared_checkers c WHERE c.state='ready'
                              AND c.service=b.service AND c.hash=b.hash)
            GROUP BY b.service,b.hash
            HAVING MAX(b.protected_until)<=? AND MAX(EXISTS(SELECT 1 FROM prepared_dependencies d JOIN jobs j ON j.core_id=d.core_id
              WHERE d.service=b.service AND d.bundle_key=b.key
              AND j.status IN ('waiting','preparing','judging','running')))=0
            ORDER BY touched,b.service,b.hash""", (service, checksum, time.time())).fetchall()
        selected = []
        for owner, h, size, _ in rows:
            if needed <= 0:
                break
            selected.append((owner, h, size))
            needed -= size
        if needed > 0:
            raise ValueError('reusable disk cache is busy')
        handoff = cold_cache.handoff(self.store) if not disk_shortage else None
        for owner, h, size in selected:
            if handoff and not cold_cache.archived(self.store, owner, h):
                handoff(db, owner, h, size)
            if not self.demote(db, owner, h):
                raise ValueError('reusable disk cache is busy')
        return True

    def reserve(self, amount, *, disk_only=False):
        """Guard physical headroom before staging, then charge actual ZIP bytes at admission."""
        free = shutil.disk_usage(self.store.settings.artifact_dir).free
        shortage = max(0, amount + 2*1024**3 - free)
        if disk_only and not shortage:
            return
        with self.store.connect(write=True) as db:
            retired = self.make_room(db, 0 if disk_only else amount, disk_shortage=shortage)
        if retired:
            storage.retire(self.store)

    def pump(self):
        if not self.store.settings.prepared_artifacts_enabled:
            return
        now=time.time()
        with self.store.connect(write=True) as db:
            db.execute('''UPDATE prepared_checkers SET state='failed',error='build_not_completed',updated_at=?
                WHERE state='pending' AND job_id IN (SELECT core_id FROM jobs WHERE status IN ('failed','cancelled'))''',(now,))
            db.execute("UPDATE prepared_bundles SET state='pending' WHERE state='building' AND updated_at<?",(now-1800,))
            row=db.execute('''SELECT b.* FROM prepared_bundles b LEFT JOIN prepared_checkers c ON c.key=b.checker_key
                WHERE b.state='pending' AND (c.key IS NULL OR c.state IN ('ready','failed'))
                ORDER BY EXISTS(SELECT 1 FROM prepared_dependencies d JOIN jobs j ON j.core_id=d.core_id
                    WHERE d.service=b.service AND d.bundle_key=b.key AND j.status='waiting') DESC,
                    b.created_at LIMIT 1''').fetchone()
            if not row:return
            db.execute("UPDATE prepared_bundles SET state='building',updated_at=? WHERE service=? AND key=?",
                       (now,row['service'],row['key']))
            checker=db.execute('SELECT * FROM prepared_checkers WHERE key=?',(row['checker_key'],)).fetchone()
        path=None
        try:
            assignment=json.loads(row['assignment'])
            if checker and checker['state']=='ready':
                self._copy_checker(row['service'],checker)
                assignment['compiled_checker']={'key':checker['key'],'sha256':checker['hash'],'size':checker['size'],
                                               'url':'artifact://'+checker['hash']}
            hashes=self.hashes(assignment)
            with packed.inputs(self.store, row['service'], hashes) as (sizes, member):
                total=sum(sizes.values())
                if total>MAX_BUNDLE_BYTES-32*1024**2:raise ValueError('bundle exceeds disk capacity')
                if total > self.store.settings.prepared_cache_bytes:
                    raise ValueError('bundle exceeds reusable disk cache capacity')
                self.reserve(total + 32*1024**2, disk_only=True)
                if shutil.disk_usage(self.store.settings.artifact_dir).free<total+2*1024**3:
                    raise OSError('insufficient bundle disk headroom')
                fd,name=tempfile.mkstemp(prefix='prepared-bundle-',dir=self.store.settings.artifact_dir/'incoming')
                os.close(fd);path=Path(name)
                manifest={'format':BUNDLE_FORMAT,'files':hashes,'sizes':sizes,'catalog_digest':CATALOG_DIGEST}
                if not cold_cache.restore(self.store, row["service"], row["key"], manifest, path):
                    with zipfile.ZipFile(path,'w',compression=zipfile.ZIP_STORED,allowZip64=True) as archive:
                        # Stable bytes let nodes reuse the same cached archive after
                        # Core evicts and later regenerates an unchanged bundle.
                        manifest_entry=zipfile.ZipInfo('manifest.json',date_time=(1980,1,1,0,0,0))
                        archive.writestr(manifest_entry,canonical(manifest))
                        for h in hashes:
                            digest=hashlib.sha256();count=0
                            info=zipfile.ZipInfo('blobs/'+h);info.external_attr=(stat.S_IFREG|0o600)<<16
                            with archive.open(info,'w',force_zip64=True) as out,member(h) as incoming:
                                while block:=incoming.read(CHUNK):
                                    out.write(block);digest.update(block);count+=len(block)
                            if digest.hexdigest()!=h or count!=sizes[h]:raise ValueError('bundle source checksum differs')
            digest=hashlib.sha256()
            with path.open('rb') as incoming:
                while block:=incoming.read(CHUNK):digest.update(block)
            checksum,size=digest.hexdigest(),path.stat().st_size
            def activate(db):
                current=db.execute("SELECT state,proactive,protected_until FROM prepared_bundles WHERE service=? AND key=?",
                                   (row['service'],row['key'])).fetchone()
                if not current or current['state'] != 'building':
                    return
                packed.index(db, row["service"], checksum, sizes)
                db.execute("DELETE FROM prepared_cold WHERE service=? AND key=? AND hash<>?",
                           (row['service'],row['key'],checksum))
                db.execute("UPDATE prepared_bundles SET state='ready',hash=?,size=?,error=NULL,updated_at=? WHERE service=? AND key=?",
                           (checksum,size,time.time(),row['service'],row['key']))
                if current['protected_until'] > time.time():
                    cold_cache.pin(self.store,row['service'],checksum,current['protected_until'])
                enqueue = cold_cache.handoff(self.store)
                if enqueue:
                    enqueue(db,row['service'],checksum,size)
                if row['service']=='contest' and current['proactive'] and assignment.get('testcases'):
                    self.distribute(db, assignment, checksum, size)

            self.store.store_artifact(row['service'],checksum,path,size,bundle=True,activate=activate)
        except Exception as error:
            with self.store.connect(write=True) as db:
                message = type(error).__name__+': '+str(error)[:256]
                failed_at = time.time()
                db.execute("UPDATE prepared_bundles SET state='failed',error=?,updated_at=? WHERE service=? AND key=?",
                           (message,failed_at,row['service'],row['key']))
                if checker:
                    record_bundle(db, row['service'], checker['job_id'], message, failed_at)
        finally:
            if path:path.unlink(missing_ok=True)

    def distribute(self, db, assignment, checksum, size):
        assignment['disk_bundle']={'format':BUNDLE_FORMAT,'sha256':checksum,'size':size,'url':'artifact://'+checksum}
        assignment['task_type']=BUNDLE_PROTOCOL
        nodes=db.execute("SELECT * FROM nodes WHERE enabled=1 AND catalog_digest=? AND last_seen_at>?",
                         (CATALOG_DIGEST,time.time()-self.store.settings.node_online_seconds)).fetchall()
        busy = {r[0] for r in db.execute("""SELECT t.node_id FROM job_artifacts a
            JOIN prepared_targets t ON t.core_id=a.core_id JOIN jobs j ON j.core_id=a.core_id
            WHERE a.service='contest' AND a.hash=? AND j.kind=?
              AND j.status IN ('waiting','preparing','judging','running')""", (checksum,BUNDLE_PROTOCOL))}
        busy.update(r[0] for r in db.execute('''SELECT t.node_id FROM prepared_downloads d
            JOIN prepared_targets t ON t.core_id=d.core_id JOIN jobs j ON j.core_id=d.core_id
            WHERE d.checksum=? AND j.status='completed' AND j.finished_at>?
              AND json_extract(j.result,'$.ready')=1''', (checksum,time.time()-1800)))
        for node in nodes:
            if node['id'] in busy or 'contest' not in self.store.node_services(node):
                continue
            if BUNDLE_PROTOCOL in json.loads(node['capabilities']):
                core_id = self.internal_job(db,'contest',assignment,[CATALOG_CAPABILITY,BUNDLE_PROTOCOL],target=node['id'])
                history.remember(db, core_id, {"problem": assignment.get("problem")}, None, service="contest")
                db.execute('INSERT INTO prepared_downloads VALUES(?,?)', (core_id,checksum))

    def warm_package(self,path,parsed):
        if not self.store.settings.prepared_artifacts_enabled:return None
        from zoj_judge_formats.catalog import assignment_profile
        judge=parsed['judge']
        assignment={**assignment_profile('cpp17'),
            'submission':{'submission_id':'prepared','language':'cpp17','source_code':''},
            'testcases':[],'package_files':[]}
        files={}
        for case in judge['testcases']:
            result={'display_order':case['index']}
            for field,key in (('input','input_sha'),('output','answer_sha')):
                checksum=case[key];files[checksum]=case[field]
                result[field+'_url']='artifact://'+checksum
                result[field+'_sha256']=checksum
            assignment['testcases'].append(result)
        for item in judge['resources']:
            if item['role'] not in {'checker','interactor','package-resource'}:continue
            files[item['sha256']]=item['path']
            resource={**item,'original_filename':item['name'],'url':'artifact://'+item['sha256']}
            if item['role'] in {'checker','interactor'}:
                languages={'.c':'c99','.cpp':'cpp17','.cc':'cpp17','.cxx':'cpp17','.py':'python311',
                    '.java':'java8','.kt':'kotlin','.js':'javascript','.ts':'typescript','.cs':'csharp','.go':'go','.rs':'rust'}
                language=item.get('source_language')or languages.get(Path(item['name']).suffix.lower(),'cpp17')
                resource.update(source_language=language,runtime_profile_id=item.get('runtime_profile_id')or runtime_profile_id(language))
            assignment['package_files'].append(resource)
        cached = self.store.cached_artifacts('problems', files)
        with zipfile.ZipFile(path)as archive:
            for checksum,name in files.items():
                if checksum in cached:
                    continue
                fd,temporary=tempfile.mkstemp(prefix='prepared-input-',dir=self.store.settings.artifact_dir/'incoming')
                try:
                    count=0;digest=hashlib.sha256()
                    with os.fdopen(fd,'wb')as out,archive.open(name)as incoming:
                        while block:=incoming.read(CHUNK):
                            count+=len(block)
                            if count>MAX_MEMBER:raise ValueError('package input exceeds file limit')
                            digest.update(block);out.write(block)
                    if digest.hexdigest()!=checksum:raise ValueError('package checksum differs')
                    self.store.store_artifact('problems',checksum,Path(temporary),count)
                finally:Path(temporary).unlink(missing_ok=True)
        return self.warm('problems',assignment, title=parsed.get('document', {}).get('title', ''))

    def retain_sql(self):
        return """ AND NOT EXISTS(SELECT 1 FROM bundle_build_files f
            WHERE f.service=artifacts.service AND f.backing=artifacts.hash)
            AND NOT EXISTS(SELECT 1 FROM packed_job_files f
            WHERE f.service=artifacts.service AND f.archive=artifacts.hash)
            AND NOT EXISTS(SELECT 1 FROM prepared_checkers c WHERE c.service=artifacts.service
            AND c.hash=artifacts.hash AND c.state='ready')
            AND NOT EXISTS(SELECT 1 FROM prepared_bundles b
            WHERE b.service=artifacts.service AND b.state='ready' AND b.hash=artifacts.hash)
            AND NOT EXISTS(SELECT 1 FROM prepared_checkers c JOIN prepared_bundles b ON c.key=b.checker_key
            WHERE c.hash=artifacts.hash AND c.state='ready' AND b.service=artifacts.service AND b.state='ready')"""

    def expire(self, db, now):
        db.execute('''DELETE FROM prepared_bundles WHERE updated_at<? AND protected_until<=? AND state IN ('evicted','failed')
            AND NOT EXISTS(SELECT 1 FROM prepared_cold c WHERE c.service=prepared_bundles.service AND c.key=prepared_bundles.key)
            AND NOT EXISTS(
            SELECT 1 FROM prepared_dependencies d JOIN jobs j ON j.core_id=d.core_id
            WHERE d.service=prepared_bundles.service AND d.bundle_key=prepared_bundles.key
              AND j.status IN ('waiting','preparing','judging','running'))''',(now-7*86400,now))
        db.execute('''DELETE FROM prepared_checkers WHERE updated_at<? AND state IN ('ready','failed')
            AND NOT EXISTS(SELECT 1 FROM prepared_bundles b WHERE b.checker_key=prepared_checkers.key)''',(now-7*86400,))

    def checker(self,service,key):
        with self.store.connect()as db:
            row=db.execute('''SELECT c.* FROM prepared_checkers c WHERE c.key=? AND EXISTS(
                SELECT 1 FROM prepared_bundles b WHERE b.service=? AND b.checker_key=c.key)''',(key,service)).fetchone()
        if not row:return None
        return {'key':key,'state':row['state'],'sha256':row['hash'],'size':row['size'],'error':row['error']}
