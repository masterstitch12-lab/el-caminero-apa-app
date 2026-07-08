'use strict';
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'elcaminero.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS players (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  nickname      TEXT,
  role          TEXT DEFAULT 'Member',     -- Captain / Co-Captain / Member
  sl8           INTEGER,                    -- 8-ball skill level (2-7), NULL if not an 8-ball player
  sl9           INTEGER,                    -- 9-ball skill level (1-9), NULL if not a 9-ball player
  apa_id        TEXT,                       -- APA member number
  wins8         INTEGER DEFAULT 0,          -- 8-ball individual matches won
  played8       INTEGER DEFAULT 0,          -- 8-ball individual matches played
  wins9         INTEGER DEFAULT 0,          -- 9-ball individual matches won
  played9       INTEGER DEFAULT 0,          -- 9-ball individual matches played
  notes         TEXT,
  joined        TEXT DEFAULT (date('now')),
  active        INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS matches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  date          TEXT NOT NULL,
  format        TEXT NOT NULL,              -- '8' or '9'
  opponent      TEXT NOT NULL,
  venue         TEXT DEFAULT "Eddy's Tavern",
  home          INTEGER DEFAULT 1,
  team_points   INTEGER DEFAULT 0,
  opp_points    INTEGER DEFAULT 0,
  status        TEXT DEFAULT 'scheduled',   -- scheduled / final
  notes         TEXT
);

CREATE TABLE IF NOT EXISTS match_games (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id      INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id     INTEGER REFERENCES players(id) ON DELETE SET NULL,
  opp_name      TEXT,
  our_sl        INTEGER,
  opp_sl        INTEGER,
  won           INTEGER DEFAULT 0,          -- 1 our player won
  our_pts       INTEGER DEFAULT 0,
  opp_pts       INTEGER DEFAULT 0
);
`);

// ---- lightweight migration: add any missing columns to existing databases ----
// Keeps older installs (with the original players table) working after upgrade.
function ensureColumns() {
  const cols = db.prepare('PRAGMA table_info(players)').all().map(c => c.name);
  const add = [
    ['apa_id',  "ALTER TABLE players ADD COLUMN apa_id TEXT"],
    ['wins8',   "ALTER TABLE players ADD COLUMN wins8 INTEGER DEFAULT 0"],
    ['played8', "ALTER TABLE players ADD COLUMN played8 INTEGER DEFAULT 0"],
    ['wins9',   "ALTER TABLE players ADD COLUMN wins9 INTEGER DEFAULT 0"],
    ['played9', "ALTER TABLE players ADD COLUMN played9 INTEGER DEFAULT 0"],
    ['notes',   "ALTER TABLE players ADD COLUMN notes TEXT"],
  ];
  for (const [name, sql] of add) if (!cols.includes(name)) db.exec(sql);
}
ensureColumns();

function seed() {
  const count = db.prepare('SELECT COUNT(*) c FROM players').get().c;
  if (count > 0) return;

  // Real El Caminero (02) roster — merged 8-Ball (Div 041, Summer 2026)
  // and 9-Ball (Div 241, Spring 2026). NULL SL = player does not play that format.
  // Columns: name, nickname, role, sl8, sl9, apa_id, wins8, played8, wins9, played9, notes
  const roster = [
    ['Miguel Lopez',       'Cap',  'Captain', 7,    7,    '78502349', 0, 1, 7, 9,  'Team captain'],
    ['Gerardo Higareda',   null,   'Member',  4,    3,    '78502159', 1, 1, 8, 12, ''],
    ['Olegario Zarazua',   'Ole',  'Member',  5,    5,    '78504471', 0, 1, 10,15, ''],
    ['Jose Cantu',         null,   'Member',  3,    2,    '78504600', 1, 1, 1, 6,  ''],
    ['Javier Cubaque',     null,   'Member',  4,    null, '78502126', 1, 1, 0, 0,  ''],
    ['Francisco Aldape',   null,   'Member',  6,    null, '78504002', 0, 0, 0, 0,  ''],
    ['Eduardo Andaverde',  null,   'Member',  4,    null, '78503554', 0, 0, 0, 0,  ''],
    ['Fabian Rivas',       null,   'Member',  null, null, '78504652', 0, 0, 0, 0,  '8-Ball SL pending'],
    ['Jose Castillo',      null,   'Member',  null, 6,    '78504027', 0, 0, 6, 9,  '9-Ball roster'],
    ['Francisco Ruiz',     null,   'Member',  null, 6,    null,       0, 0, 0, 0,  '9-Ball roster · APA ID pending'],
    ['Ramiro Montemayor',  null,   'Member',  null, 3,    null,       0, 0, 0, 0,  '9-Ball roster · APA ID pending'],
    ['Valerie Ledezma',    'Val',  'Member',  null, 1,    '78504637', 0, 0, 0, 1,  '9-Ball roster'],
  ];
  const insP = db.prepare(`INSERT INTO players
    (name,nickname,role,sl8,sl9,apa_id,wins8,played8,wins9,played9,notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  roster.forEach(r => insP.run(...r));

  const insM = db.prepare(`INSERT INTO matches (date,format,opponent,home,team_points,opp_points,status)
                           VALUES (?,?,?,?,?,?,?)`);
  const upcoming = [
    ['2026-07-09','8','TBD Opponent',1,0,0,'scheduled'],
  ];
  upcoming.forEach(p => insM.run(...p));
}
seed();

module.exports = db;
