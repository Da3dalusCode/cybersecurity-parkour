-- Retain the original table so upgrades and fresh installs use the same script.
-- The current Worker only writes to players and best_runs below.
CREATE TABLE IF NOT EXISTS standings (
  season INTEGER NOT NULL,
  shift INTEGER NOT NULL CHECK(shift BETWEEN 0 AND 6),
  board TEXT NOT NULL CHECK(board IN ('time','points')),
  player TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 4),
  score INTEGER NOT NULL CHECK(score>0),
  ms INTEGER NOT NULL CHECK(ms>0),
  posted INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (season,shift,board,player)
);

CREATE TABLE IF NOT EXISTS players (
  season INTEGER NOT NULL,
  player TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 64),
  PRIMARY KEY (season,player)
);
CREATE TABLE IF NOT EXISTS best_runs (
  season INTEGER NOT NULL,
  player TEXT NOT NULL,
  shift INTEGER NOT NULL CHECK(shift>=0),
  score INTEGER NOT NULL CHECK(score>0),
  ms INTEGER NOT NULL CHECK(ms>0),
  posted INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (season,player,shift)
);

-- Keep the most recently used name. A verified run only counts once, even
-- if it used to be listed on both the points and fastest time boards.
INSERT OR IGNORE INTO players (season,player,name)
  SELECT season,player,name FROM standings WHERE board='points' ORDER BY posted DESC,shift;
-- Reapplying the schema also picks up improvements posted by the old Worker
-- during rollout without overwriting a newer, stronger result.
INSERT INTO best_runs (season,player,shift,score,ms,posted)
  SELECT season,player,shift,score,ms,posted FROM standings WHERE board='points'
  ON CONFLICT (season,player,shift) DO UPDATE
    SET score=excluded.score,ms=excluded.ms,posted=excluded.posted
    WHERE excluded.score>score OR (excluded.score=score AND excluded.ms<ms);

-- Reads and submission receipts use the same ordering, including exact ties.
CREATE VIEW IF NOT EXISTS rankings AS
SELECT season, player, name, SUM(score) AS score, COUNT(*) AS shifts,
  ROW_NUMBER() OVER (
    PARTITION BY season ORDER BY SUM(score) DESC, SUM(ms), MAX(posted), player
  ) AS rank
FROM best_runs JOIN players USING (season,player)
GROUP BY season,player,name;
