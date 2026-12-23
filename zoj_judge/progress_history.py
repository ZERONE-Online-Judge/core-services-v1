"""Bounded, attempt-scoped snapshots of progress received by Core."""

SCHEMA = """
CREATE TABLE IF NOT EXISTS judge_performance (
    core_id TEXT PRIMARY KEY REFERENCES jobs(core_id) ON DELETE CASCADE,
    metrics TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS judge_progress_points (
    core_id TEXT NOT NULL REFERENCES jobs(core_id) ON DELETE CASCADE,
    attempt INTEGER NOT NULL,
    seq INTEGER NOT NULL,
    assigned_at REAL NOT NULL,
    received_at REAL NOT NULL,
    phase TEXT NOT NULL,
    current INTEGER,
    total INTEGER,
    PRIMARY KEY(core_id, attempt, seq)
) WITHOUT ROWID;
"""
MAX_POINTS = 120
MIN_INTERVAL = 1.0


def record(db, job, data, now):
    # Called under the same lease and transaction as the accepted report.
    # Do not turn late evidence from another testcase into apparent progress.
    if (job["assigned_at"] is None or
            (job["status"] == "judging" and data.status == "preparing") or
            (data.progress_current is not None and job["current"] is not None
             and data.progress_current < job["current"])):
        return
    key = (job["core_id"], job["attempts"])
    phase = data.progress_phase or data.status
    current = data.progress_current
    total = data.progress_total if data.progress_total is not None else job["total"]
    tail = db.execute("""SELECT seq,received_at,phase,current,total FROM judge_progress_points
                         WHERE core_id=? AND attempt=? ORDER BY seq DESC LIMIT 2""", key).fetchall()
    seq = 0
    if tail:
        last = tail[0]
        if (last["phase"], last["current"], last["total"]) == (phase, current, total):
            return
        # Keep the first report per phase. Replace a closely spaced trailing
        # sample until it is a second away from the previous fixed sample.
        moving = (len(tail) == 2 and phase == last["phase"] == tail[1]["phase"]
                  and last["total"] == total == tail[1]["total"]
                  and last["received_at"] - tail[1]["received_at"] < MIN_INTERVAL)
        seq = last["seq"] if moving else last["seq"] + 1
    if seq >= MAX_POINTS:
        # Thin long attempts without losing the initial sample or the latest
        # reports. Prefer phase transitions over ordinary intermediate points.
        rows = db.execute("""SELECT * FROM judge_progress_points WHERE core_id=? AND attempt=?
                             ORDER BY seq""", key).fetchall()
        keep = [r for i, r in enumerate(rows) if i % 2 == 0 or r["phase"] != rows[i-1]["phase"]]
        if len(keep) >= MAX_POINTS - 1:
            keep = rows[::2]
        db.execute("DELETE FROM judge_progress_points WHERE core_id=? AND attempt=?", key)
        db.executemany("INSERT INTO judge_progress_points VALUES(?,?,?,?,?,?,?,?)", [
            (*key, i, r["assigned_at"], r["received_at"], r["phase"], r["current"], r["total"])
            for i, r in enumerate(keep)
        ])
        seq = len(keep)
    db.execute("INSERT OR REPLACE INTO judge_progress_points VALUES(?,?,?,?,?,?,?,?)",
               (*key, seq, job["assigned_at"], now, phase, current, total))


def read(db, core_id):
    return [dict(r) for r in db.execute(
        """SELECT attempt,assigned_at,received_at,phase,current,total FROM judge_progress_points
           WHERE core_id=? ORDER BY attempt,seq""", (core_id,))]
