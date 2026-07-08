'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, '..', 'public');

const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.ico':'image/x-icon' };

function send(res, code, data, type='application/json') {
  const body = type === 'application/json' ? JSON.stringify(data) : data;
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control':'no-store' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', c => { b += c; if (b.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(b ? JSON.parse(b) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

// ---- 8-ball "games must win" race chart (shooter SL row -> opp SL col) ----
const RACE8 = {
  2:{2:2,3:2,4:2,5:2,6:2,7:2}, 3:{2:3,3:2,4:2,5:2,6:2,7:2},
  4:{2:4,3:3,4:3,5:3,6:2,7:2}, 5:{2:4,3:4,4:4,5:4,6:3,7:3},
  6:{2:5,3:5,4:5,5:5,6:5,7:4}, 7:{2:5,3:5,4:5,5:5,6:5,7:5},
};
function race8(a,b){ return (RACE8[a]&&RACE8[a][b])||5; }

// ---- 9-ball points-to-win chart (SL 1-9) ----
const PTS9 = {1:14,2:19,3:25,4:31,5:38,6:46,7:55,8:65,9:75};

// ---- helpers ----
const clamp = (n,lo,hi) => Math.max(lo, Math.min(hi, n));
function winPct(w, p){ return p > 0 ? Math.round((w / p) * 100) : null; }

// Enrich a raw player row with computed win percentages.
function enrich(p){
  if (!p) return p;
  return { ...p, winPct8: winPct(p.wins8||0, p.played8||0),
                 winPct9: winPct(p.wins9||0, p.played9||0) };
}

// Estimated win probability for one individual matchup.
// base 50 + skill-level edge + historical-form edge, clamped to 5..95.
function matchupProb(ourSL, theirSL, ourWinPct){
  let prob = 50 + (ourSL - theirSL) * 8;
  if (ourWinPct != null) prob += (ourWinPct/100 - 0.5) * 30;
  return Math.round(clamp(prob, 5, 95));
}
function matchupNote(ourSL, theirSL){
  if (ourSL > theirSL + 1) return 'SL advantage — go for the win.';
  if (ourSL < theirSL - 1) return 'Tough matchup — play defense, make them earn it.';
  return 'Neutral matchup — execution wins.';
}
function teamNote(prob){
  if (prob >= 60) return 'Strong edge on paper — set the pace and close it out.';
  if (prob >= 45) return 'Competitive night — shot selection and safeties decide it.';
  return 'Underdog on paper — lean on defense and make them earn every game.';
}

// combinations of k items from arr (indices)
function combos(arr, k){
  const out = [];
  (function pick(start, chosen){
    if (chosen.length === k){ out.push(chosen.slice()); return; }
    for (let i = start; i < arr.length; i++){ chosen.push(arr[i]); pick(i+1, chosen); chosen.pop(); }
  })(0, []);
  return out;
}
// all permutations of [0..n-1]
function permutations(n){
  const res = [], a = Array.from({length:n}, (_,i)=>i);
  (function perm(k){
    if (k === n){ res.push(a.slice()); return; }
    for (let i = k; i < n; i++){ [a[k],a[i]]=[a[i],a[k]]; perm(k+1); [a[k],a[i]]=[a[i],a[k]]; }
  })(0);
  return res;
}

const api = {
  'GET /api/team': () => ({
    name: 'El Caminero (02)',
    city: 'McAllen / Rio Grande Valley, TX',
    night: 'Thursdays',
    venue: "Eddy's Tavern",
    divisions: ['8-Ball','9-Ball'],
  }),

  'GET /api/players': () =>
    db.prepare('SELECT * FROM players WHERE active=1 ORDER BY role, name').all().map(enrich),

  'GET /api/players/:id': (b, id) => enrich(db.prepare('SELECT * FROM players WHERE id=?').get(id)),

  'POST /api/players': (b) => {
    const sl8 = b.sl8 === '' || b.sl8 == null ? null : +b.sl8;
    const sl9 = b.sl9 === '' || b.sl9 == null ? null : +b.sl9;
    const r = db.prepare(`INSERT INTO players
      (name,nickname,role,sl8,sl9,apa_id,notes,wins8,played8,wins9,played9)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(b.name, b.nickname||null, b.role||'Member',
      sl8, sl9, b.apa_id||null, b.notes||null,
      +b.wins8||0, +b.played8||0, +b.wins9||0, +b.played9||0);
    return enrich(db.prepare('SELECT * FROM players WHERE id=?').get(r.lastInsertRowid));
  },

  'PUT /api/players/:id': (b, id) => {
    const sl8 = b.sl8 === '' || b.sl8 == null ? null : +b.sl8;
    const sl9 = b.sl9 === '' || b.sl9 == null ? null : +b.sl9;
    db.prepare(`UPDATE players SET name=?,nickname=?,role=?,sl8=?,sl9=?,apa_id=?,notes=?,
      wins8=?,played8=?,wins9=?,played9=?,active=? WHERE id=?`)
      .run(b.name, b.nickname||null, b.role||'Member', sl8, sl9,
           b.apa_id||null, b.notes||null,
           +b.wins8||0, +b.played8||0, +b.wins9||0, +b.played9||0,
           b.active===0?0:1, id);
    return enrich(db.prepare('SELECT * FROM players WHERE id=?').get(id));
  },

  // update a player's W/P record for one format after a match night
  // body: { format:'8'|'9', wins:N, played:N }  (absolute totals)
  'PUT /api/players/:id/stats': (b, id) => {
    const fmt = String(b.format) === '9' ? '9' : '8';
    const w = Math.max(0, +b.wins || 0), p = Math.max(0, +b.played || 0);
    if (fmt === '8') db.prepare('UPDATE players SET wins8=?,played8=? WHERE id=?').run(w, p, id);
    else            db.prepare('UPDATE players SET wins9=?,played9=? WHERE id=?').run(w, p, id);
    return enrich(db.prepare('SELECT * FROM players WHERE id=?').get(id));
  },

  'DELETE /api/players/:id': (b, id) => {
    db.prepare('UPDATE players SET active=0 WHERE id=?').run(id);
    return { ok: true };
  },

  'GET /api/matches': () =>
    db.prepare('SELECT * FROM matches ORDER BY date DESC').all(),

  'POST /api/matches': (b) => {
    const r = db.prepare(`INSERT INTO matches (date,format,opponent,home,team_points,opp_points,status,notes)
      VALUES (?,?,?,?,?,?,?,?)`).run(b.date, String(b.format), b.opponent,
      b.home===0?0:1, +b.team_points||0, +b.opp_points||0, b.status||'scheduled', b.notes||null);
    return db.prepare('SELECT * FROM matches WHERE id=?').get(r.lastInsertRowid);
  },

  'PUT /api/matches/:id': (b, id) => {
    db.prepare(`UPDATE matches SET date=?,format=?,opponent=?,home=?,team_points=?,opp_points=?,status=?,notes=? WHERE id=?`)
      .run(b.date, String(b.format), b.opponent, b.home===0?0:1, +b.team_points||0,
           +b.opp_points||0, b.status||'scheduled', b.notes||null, id);
    return db.prepare('SELECT * FROM matches WHERE id=?').get(id);
  },

  'DELETE /api/matches/:id': (b, id) => {
    db.prepare('DELETE FROM matches WHERE id=?').run(id);
    return { ok: true };
  },

  'GET /api/stats': () => {
    const finals = db.prepare("SELECT * FROM matches WHERE status='final'").all();
    let w=0,l=0,pf=0,pa=0, by={'8':{w:0,l:0},'9':{w:0,l:0}};
    for (const m of finals) {
      pf += m.team_points; pa += m.opp_points;
      const win = m.team_points > m.opp_points;
      if (win){w++;by[m.format].w++;} else {l++;by[m.format].l++;}
    }
    const next = db.prepare("SELECT * FROM matches WHERE status='scheduled' ORDER BY date ASC LIMIT 1").get();
    return { wins:w, losses:l, pointsFor:pf, pointsAgainst:pa, byFormat:by,
             played:finals.length, next };
  },

  // race calculator
  'GET /api/race': (b, _id, q) => {
    const fmt = q.get('format')==='9' ? '9' : '8';
    const a = +q.get('a'), c = +q.get('b');
    if (fmt==='8') return { format:'8', you: race8(a,c), opp: race8(c,a) };
    return { format:'9', you: PTS9[a]||31, opp: PTS9[c]||31 };
  },

  // lineup helper: quick legality check of a chosen 5
  // body: { format:'8'|'9', playerIds:[...] }
  'POST /api/lineup/check': (b) => {
    const fmt = String(b.format) === '9' ? '9' : '8';
    const ids = Array.isArray(b.playerIds) ? b.playerIds.slice(0,5) : [];
    const players = ids.map(id =>
      db.prepare('SELECT * FROM players WHERE id=?').get(id)).filter(Boolean);

    const slKey = fmt === '8' ? 'sl8' : 'sl9';
    const total = players.reduce((s,p)=>s+ (p[slKey]||0), 0);
    const warnings = [];
    let ok = true;

    if (fmt === '8') {
      if (total > 23) { ok=false;
        warnings.push(`23-Rule violation: your five 8-Ball skill levels total ${total} (max 23). Trim ${total-23}.`); }
      else warnings.push(`23-Rule OK: total ${total} of 23.`);
    } else {
      const seniors = players.filter(p => p.sl9 >= 6);
      if (seniors.length > 2) { ok=false;
        warnings.push(`Senior limit violation: ${seniors.length} players are SL 6+ (max 2 per night in 9-Ball).`); }
      else warnings.push(`Senior limit OK: ${seniors.length} of 2 senior players (SL 6+).`);
    }
    return { format:fmt, count:players.length, total, ok, warnings,
             players: players.map(p=>({id:p.id,name:p.name,nickname:p.nickname,sl:p[slKey]})) };
  },

  // ---- LINEUP SUGGESTION ENGINE ----
  // body: {
  //   format: '8'|'9',
  //   availableIds: [ids],     // players available tonight (default: all active)
  //   lockedIds:    [ids],     // must appear in every suggestion
  //   opponents:    [{name, sl}]  // 0..5 opponent players (optional, enables matchups)
  // }
  'POST /api/lineup/suggest': (b) => {
    const fmt = String(b.format) === '9' ? '9' : '8';
    const slKey = fmt === '8' ? 'sl8' : 'sl9';
    const pctKey = fmt === '8' ? 'winPct8' : 'winPct9';

    // pool = active players available tonight who have a skill level for this format
    let pool = db.prepare('SELECT * FROM players WHERE active=1').all().map(enrich);
    const availSet = Array.isArray(b.availableIds) && b.availableIds.length
      ? new Set(b.availableIds.map(Number)) : null;
    if (availSet) pool = pool.filter(p => availSet.has(p.id));
    pool = pool.filter(p => p[slKey] != null);

    const lockedSet = new Set((Array.isArray(b.lockedIds) ? b.lockedIds : []).map(Number));
    const locked = pool.filter(p => lockedSet.has(p.id));
    const rest   = pool.filter(p => !lockedSet.has(p.id));

    if (locked.length > 5)
      return { format:fmt, suggestions:[], note:'You locked more than 5 players — unlock some.' };
    if (pool.length < 5)
      return { format:fmt, suggestions:[], note:`Only ${pool.length} available player(s) with a ${fmt}-Ball skill level. Mark at least 5 available.` };

    // opponents (pad to 5 with unknown slots so assignment is a clean 5x5)
    const rawOpp = Array.isArray(b.opponents) ? b.opponents
      .map(o => ({ name:(o.name||'').trim(), sl: o.sl===''||o.sl==null ? null : +o.sl }))
      .filter(o => o.name || o.sl != null) : [];
    const hasOpp = rawOpp.length > 0;
    const opp = Array.from({length:5}, (_,i) => rawOpp[i] || { name:'', sl:null });

    // build the 5-player combinations that always include the locked players
    const need = 5 - locked.length;
    const fills = need > 0 ? combos(rest, need) : [[]];

    let candidates = fills.map(fill => {
      const five = locked.concat(fill);
      const total = five.reduce((s,p)=> s + p[slKey], 0);
      const seniors = five.filter(p => p.sl9 >= 6).length;
      const valid = fmt === '8' ? total <= 23 : seniors <= 2;
      return { five, total, seniors, valid };
    }).filter(c => c.valid);

    if (!candidates.length)
      return { format:fmt, suggestions:[], hasOpponents:hasOpp,
        note: fmt === '8'
          ? 'No legal 5-player combo stays within the 23-Rule from the available pool. Free up a lower skill-level player.'
          : 'No legal combo — too many SL 6+ players available (max 2 can play).' };

    // cheap pre-score to shortlist before the heavier matchup optimization
    const cheap = c => c.five.reduce((s,p)=> s + p[slKey] + ((p[pctKey]!=null?(p[pctKey]-50):0)/25), 0);
    candidates.sort((a,z)=> cheap(z) - cheap(a));
    const shortlist = candidates.slice(0, 40);

    const perms = permutations(5);
    const scored = shortlist.map(c => {
      let matchups = null, teamProb;
      if (hasOpp) {
        // probability matrix: our player i vs opponent slot j
        const M = c.five.map(p => opp.map(o =>
          o.sl != null ? matchupProb(p[slKey], o.sl, p[pctKey]) : 50));
        // brute-force the best assignment of our 5 to the 5 opponent slots
        let best = -1, bestPerm = perms[0];
        for (const pm of perms) {
          let s = 0; for (let j=0;j<5;j++) s += M[pm[j]][j];
          if (s > best) { best = s; bestPerm = pm; }
        }
        matchups = bestPerm.map((ourIdx, j) => {
          const p = c.five[ourIdx], o = opp[j];
          const known = o.sl != null;
          return {
            our:  { name:p.name, nickname:p.nickname, sl:p[slKey], winPct:p[pctKey] },
            opp:  known ? { name:o.name||'Opp '+(j+1), sl:o.sl } : (o.name ? {name:o.name, sl:null} : null),
            ourRace: known ? (fmt==='8'? race8(p[slKey],o.sl) : (PTS9[p[slKey]]||null)) : null,
            oppRace: known ? (fmt==='8'? race8(o.sl,p[slKey]) : (PTS9[o.sl]||null)) : null,
            winProb: known ? M[ourIdx][j] : null,
            note: known ? matchupNote(p[slKey], o.sl) : 'Opponent SL unknown — scout on the fly.',
          };
        });
        const known = matchups.filter(m => m.winProb != null);
        teamProb = known.length ? Math.round(known.reduce((s,m)=>s+m.winProb,0)/known.length) : 50;
      } else {
        // no opponent entered: intrinsic strength estimate
        const mid = fmt === '8' ? 4.5 : 5;
        const ests = c.five.map(p => clamp(50 + (p[slKey]-mid)*4 + (p[pctKey]!=null?(p[pctKey]-50)*0.3:0), 5, 95));
        teamProb = Math.round(ests.reduce((s,x)=>s+x,0)/ests.length);
      }
      return { ...c, matchups, teamProb };
    });

    scored.sort((a,z)=> z.teamProb - a.teamProb || z.total - a.total);
    const suggestions = scored.slice(0, 5).map((c, i) => ({
      rank: i+1,
      players: c.five.map(p => ({ id:p.id, name:p.name, nickname:p.nickname,
                                  sl:p[slKey], winPct:p[pctKey] })),
      total_sl: c.total,
      seniors: c.seniors,
      valid: c.valid,
      teamWinProb: c.teamProb,
      strategic_note: teamNote(c.teamProb),
      matchups: c.matchups,
    }));

    return { format:fmt, hasOpponents:hasOpp, count:suggestions.length,
             poolSize: pool.length, suggestions,
             note: hasOpp ? null : 'Add the opponent roster for matchup-by-matchup analysis and win probabilities.' };
  },

  'GET /api/learn': () => ({
    videos: [
      { title:'How to Play 8-Ball — The "Official Rules"',
        by:'Dr. Dave Billiards', tag:'8-Ball',
        url:'https://www.youtube.com/watch?v=c-4URzvawhs',
        desc:'Clear walkthrough of real 8-ball rules (better than bar rules).' },
      { title:'How to Play 9-Ball — The "Official Rules"',
        by:'Dr. Dave Billiards', tag:'9-Ball',
        url:'https://www.youtube.com/results?search_query=dr+dave+how+to+play+9-ball+official+rules',
        desc:'Basic rules, the break, push-out, strategy, and the 3-foul rule.' },
      { title:'How to Keep Score (8-Ball & 9-Ball)',
        by:'APA — poolplayers.com', tag:'Scoring',
        url:'https://poolplayers.com/score/',
        desc:'Official APA scorekeeping videos and a blank scoresheet.' },
      { title:'Fundamentals: Stance, Grip & Stroke',
        by:'Search', tag:'Drills',
        url:'https://www.youtube.com/results?search_query=pool+fundamentals+stance+grip+stroke+for+beginners',
        desc:'Build a repeatable stroke — the foundation of everything.' },
      { title:'Cue Ball Control & Position Play',
        by:'Search', tag:'Drills',
        url:'https://www.youtube.com/results?search_query=pool+cue+ball+control+position+play+drills',
        desc:'Stop, follow, and draw — leaving yourself the next shot.' },
    ],
    rules: [
      { t:'The 23-Rule (8-Ball)',
        d:'A team cannot play five players in one night whose 8-Ball skill levels add up to more than 23. Keeps teams from stacking all high-level players.' },
      { t:'Senior Limit (9-Ball)',
        d:'Only two "senior" skill-level players (SL 6, 7, 8, or 9) may play per night in 9-Ball.' },
      { t:'Scoring — 8-Ball',
        d:'Each individual match is worth up to 3 points; a team can win a maximum of 15 points per night.' },
      { t:'Scoring — 9-Ball',
        d:'Players earn 1 point per ball and 2 for the 9-ball; each match is worth up to 20 points, and a team can win up to 100 points.' },
      { t:'The Equalizer® Handicap',
        d:'Each player races to a number based on their skill level vs the opponent’s, so any skill level can win. Use the Race Calculator tab.' },
    ],
    links: [
      { t:'Official APA Rules', u:'https://rules.poolplayers.com/' },
      { t:'APA Rule Booklet (PDF)', u:'http://media.poolplayers.com/tmrb/rules-booklet-english.pdf' },
      { t:'How to Keep Score', u:'https://poolplayers.com/score/' },
    ],
  }),
};

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://${req.headers.host}`);
    const pathname = u.pathname;

    if (pathname.startsWith('/api/')) {
      const parts = pathname.split('/').filter(Boolean); // e.g. api, players, 3, stats
      let id = null;
      const exactKey = `${req.method} ${pathname}`;
      let handler = api[exactKey];
      // /api/resource/:id
      if (!handler && parts.length === 3) {
        id = parts[2];
        handler = api[`${req.method} /api/${parts[1]}/:id`];
      }
      // /api/resource/:id/sub  (e.g. players/:id/stats)
      if (!handler && parts.length === 4) {
        id = parts[2];
        handler = api[`${req.method} /api/${parts[1]}/:id/${parts[3]}`];
      }
      if (!handler) return send(res, 404, { error: 'not found' });
      const body = (req.method === 'POST' || req.method === 'PUT') ? await readBody(req) : {};
      return send(res, 200, handler(body, id, u.searchParams));
    }

    // static
    let fp = path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname);
    if (!fp.startsWith(PUBLIC)) return send(res, 403, 'forbidden', 'text/plain');
    fs.readFile(fp, (err, data) => {
      if (err) return send(res, 404, 'not found', 'text/plain');
      send(res, 200, data, MIME[path.extname(fp)] || 'application/octet-stream');
    });
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, () => console.log(`El Caminero running → http://localhost:${PORT}`));
