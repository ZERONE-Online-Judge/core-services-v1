CREATE ROLE judge_writer LOGIN;
REVOKE ALL ON DATABASE judge_logs FROM PUBLIC;
GRANT CONNECT ON DATABASE judge_logs TO judge_writer;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- Never include private evidence or raw results in the page projection.
CREATE TABLE judge_logs (
    core_id text PRIMARY KEY,
    created_at double precision NOT NULL,
    finished_at double precision NOT NULL,
    service text NOT NULL,
    kind text NOT NULL,
    status text NOT NULL,
    reference text,
    summary text NOT NULL,
    detail bytea NOT NULL,
    timeline text,
    private_data bytea NOT NULL,
    result_size bigint NOT NULL,
    archived_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX judge_logs_finished ON judge_logs (finished_at);
CREATE INDEX judge_logs_reference ON judge_logs (reference, created_at DESC)
    WHERE reference IS NOT NULL;
CREATE TABLE judge_result_chunks (
    core_id text NOT NULL REFERENCES judge_logs(core_id) ON DELETE CASCADE,
    ordinal integer NOT NULL,
    payload bytea NOT NULL,
    PRIMARY KEY(core_id, ordinal)
);
GRANT SELECT, INSERT ON judge_logs, judge_result_chunks TO judge_writer;
