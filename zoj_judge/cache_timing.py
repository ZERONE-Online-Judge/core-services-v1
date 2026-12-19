"""Measure the dependency gate once per submission, before its first lease.

A shared checker may finish well before its bundle. Only the last dependency
releases the job. Later hits, evictions and rebuilds must not rewrite history.
"""
SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_cache_wait (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    started_at REAL NOT NULL, finished_at REAL, outcome TEXT
);
CREATE VIEW IF NOT EXISTS judge_cache_gate AS
    SELECT d.core_id, d.service, d.bundle_key, d.checker_key,
           COALESCE(c.state='pending',0) OR COALESCE(b.state IN ('pending','building'),0) AS blocked,
           CASE WHEN c.state='failed' OR b.state='failed' THEN 'failed' ELSE 'ready' END AS outcome
    FROM prepared_dependencies d
    LEFT JOIN prepared_checkers c ON c.key=d.checker_key
    LEFT JOIN prepared_bundles b ON b.service=d.service AND b.key=d.bundle_key;

CREATE TRIGGER IF NOT EXISTS judge_cache_start AFTER INSERT ON prepared_dependencies
WHEN EXISTS (SELECT 1 FROM judge_cache_gate WHERE core_id=NEW.core_id AND blocked)
BEGIN
    INSERT INTO judge_cache_wait(core_id,started_at)
    SELECT core_id,created_at FROM jobs WHERE core_id=NEW.core_id;
END;

CREATE TRIGGER IF NOT EXISTS judge_cache_interrupt AFTER UPDATE OF status ON jobs
WHEN OLD.status='waiting' AND NEW.status<>'waiting'
BEGIN
    UPDATE judge_cache_wait SET finished_at=MAX(started_at,COALESCE(NEW.finished_at,NEW.updated_at)),
        outcome=CASE WHEN NEW.finished_at IS NOT NULL THEN 'interrupted' ELSE 'estimated' END
    WHERE core_id=NEW.core_id AND finished_at IS NULL;
END;
"""

# Trigger in the same transaction as completion, including a failed build
# that permits execution using individual files or the original checker.
for table, pending, match in (
    ("prepared_checkers", "('pending')", "checker_key=NEW.key"),
    ("prepared_bundles", "('pending','building')", "service=NEW.service AND bundle_key=NEW.key"),
):
    SCHEMA += f"""
    CREATE TRIGGER IF NOT EXISTS judge_cache_finish_{table} AFTER UPDATE OF state ON {table}
    WHEN OLD.state IN {pending} AND NEW.state NOT IN {pending}
    BEGIN
        UPDATE judge_cache_wait SET finished_at=MAX(started_at,NEW.updated_at),
            outcome=(SELECT outcome FROM judge_cache_gate WHERE core_id=judge_cache_wait.core_id)
        WHERE finished_at IS NULL AND core_id IN
            (SELECT core_id FROM judge_cache_gate WHERE {match} AND NOT blocked);
    END;
    """
