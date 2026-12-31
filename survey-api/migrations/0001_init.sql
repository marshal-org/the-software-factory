-- One row per person who started. No name, no company, no email.
CREATE TABLE responses (
  id          TEXT PRIMARY KEY,
  version     TEXT NOT NULL,             -- version of the questions this person saw
  started_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  finished_at TEXT,                      -- empty: stopped in the middle
  same_ip     INTEGER                    -- people on the same address, filled when addresses are deleted
);

-- One row per answered question, saved the moment it is given.
CREATE TABLE answers (
  response_id TEXT NOT NULL,
  question    TEXT NOT NULL,
  value       TEXT NOT NULL,             -- JSON, exactly as it was sent
  answered_at TEXT NOT NULL,
  PRIMARY KEY (response_id, question)
) WITHOUT ROWID;

-- Only for finding spam. Emptied 30 days after the survey closes.
CREATE TABLE ips (
  response_id TEXT NOT NULL,
  ip          TEXT NOT NULL,
  PRIMARY KEY (response_id, ip)
) WITHOUT ROWID;
CREATE INDEX ips_by_ip ON ips (ip);

-- People who asked for the report. Sorted by address and without a time on
-- purpose, so a row here cannot be matched to a row in responses.
CREATE TABLE emails (
  email TEXT PRIMARY KEY
) WITHOUT ROWID;
