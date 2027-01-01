-- How many people deleted their answers on each day. Nothing about who, or what they answered.
CREATE TABLE deletions (
  day TEXT PRIMARY KEY,
  n   INTEGER NOT NULL
) WITHOUT ROWID;
