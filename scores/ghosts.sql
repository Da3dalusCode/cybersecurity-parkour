-- Additive only. A new recording can coexist with an older high score.
CREATE TABLE IF NOT EXISTS shared_ghosts (
  season INTEGER NOT NULL,
  player TEXT NOT NULL,
  shift INTEGER NOT NULL,
  overtime INTEGER NOT NULL CHECK (overtime IN (0,1)),
  score INTEGER NOT NULL CHECK (score>0),
  ms INTEGER NOT NULL CHECK (ms>0),
  route TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  track TEXT NOT NULL,
  PRIMARY KEY (season,player,shift,overtime)
);
