-- Planned persistent data model for the online phase. Not connected to the prototype yet.
CREATE TABLE IF NOT EXISTS player_profiles (
  id UUID PRIMARY KEY,
  display_name VARCHAR(24) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_results (
  id UUID PRIMARY KEY,
  player_id UUID NOT NULL REFERENCES player_profiles(id),
  placement INTEGER NOT NULL CHECK (placement > 0),
  kills INTEGER NOT NULL DEFAULT 0 CHECK (kills >= 0),
  duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
