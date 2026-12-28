-- Separate personal bests preserve the time and score of the actual run.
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
CREATE INDEX IF NOT EXISTS points_order ON standings(season,shift,board,score DESC,ms ASC,posted ASC,player);
CREATE INDEX IF NOT EXISTS time_order ON standings(season,shift,board,ms ASC,score DESC,posted ASC,player);
