'use strict';
const $ = s => document.querySelector(s);
const api = (p, o) => fetch(p, o).then(r => r.json());
const esc = s => (s==null?'':String(s)).replace(/[&<>"]/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtDate = d => new Date(d+'T00:00:00').toLocaleDateString('en-US',
  {weekday:'short',month:'short',day:'numeric',year:'numeric'});
const slOr = v => (v==null ? '—' : v);
const pctOr = v => (v==null ? '·' : v+'%');

/* ---------- tab nav ---------- */
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('.tab'); if (!b) return;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===b));
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  $('#view-'+b.dataset.view).classList.add('active');
  if(b.dataset.view==='lineup') loadLineup();
  if(b.dataset.view==='learn') loadLearn();
  if(b.dataset.view==='roster') loadRoster();
});

/* ---------- dashboard ---------- */
async function loadDash(){
  const s = await api('/api/stats');
  const wr = s.played ? Math.round(s.wins/s.played*100) : 0;
  const cells = [
    {n:`${s.wins}–${s.losses}`, k:'Record', sub:`${wr}% win rate`},
    {n:s.pointsFor, k:'Points For', sub:`${s.pointsAgainst} against`},
    {n:`${s.byFormat['8'].w}–${s.byFormat['8'].l}`, k:'8-Ball', sub:'division record'},
    {n:`${s.byFormat['9'].w}–${s.byFormat['9'].l}`, k:'9-Ball', sub:'division record'},
  ];
  $('#stat-grid').innerHTML = cells.map(c=>`
    <div class="card felt stat"><div class="n">${esc(c.n)}</div>
    <div class="k">${esc(c.k)}</div><div class="sub">${esc(c.sub)}</div></div>`).join('');

  const m = s.next;
  $('#next-match').innerHTML = m ? matchRow(m, true) :
    `<div class="empty">No upcoming matches scheduled. Add one in the Matches tab.</div>`;
}

/* ---------- roster ---------- */
async function loadRoster(){
  const players = await api('/api/players');
  $('#roster-grid').innerHTML = players.length ? players.map(p=>{
    const cap = /Captain/.test(p.role);
    return `<div class="card">
      <div class="pl-head">
        <div><div class="pl-name">${esc(p.name)}</div>
          ${p.nickname?`<div class="pl-nick">“${esc(p.nickname)}”</div>`:''}</div>
        <span class="role-tag ${cap?'cap':''}">${esc(p.role)}</span>
      </div>
      <div class="sl-row">
        <div class="sl"><div class="v">${slOr(p.sl8)}</div><div class="l">8-Ball SL</div>
          <div class="wp">${pctOr(p.winPct8)}${p.played8?` · ${p.wins8}/${p.played8}`:''}</div></div>
        <div class="sl"><div class="v">${slOr(p.sl9)}</div><div class="l">9-Ball SL</div>
          <div class="wp">${pctOr(p.winPct9)}${p.played9?` · ${p.wins9}/${p.played9}`:''}</div></div>
      </div>
      <div class="pl-actions">
        <button class="btn ghost sm" onclick='openPlayer(${JSON.stringify(p)})'>Edit</button>
        <button class="btn danger sm" onclick="delPlayer(${p.id})">Remove</button>
      </div></div>`;
  }).join('') : `<div class="empty">No players yet.</div>`;
}

/* ---------- matches ---------- */
function matchRow(m, big){
  const final = m.status === 'final';
  const win = m.team_points > m.opp_points;
  const ha = m.home ? 'vs' : '@';
  const venue = m.home ? "Eddy's Tavern" : 'Away';
  const score = final
    ? `<div class="score ${win?'tag-w':'tag-l'}">${m.team_points}–${m.opp_points}
        <div class="pill">${win?'Win':'Loss'}</div></div>`
    : `<div class="score"><span class="pill">Scheduled</span></div>`;
  return `<div class="match">
    <div class="fmt f${m.format}">${m.format}</div>
    <div class="mid">
      <div class="opp">${esc(ha)} ${esc(m.opponent)}</div>
      <div class="meta">${fmtDate(m.date)} · ${m.format}-Ball · ${esc(venue)}</div>
    </div>
    ${score}
    ${big?'':`<div style="display:flex;gap:6px">
      <button class="btn ghost sm" onclick='openMatch(${JSON.stringify(m)})'>Edit</button>
      <button class="btn danger sm" onclick="delMatch(${m.id})">Del</button></div>`}
  </div>`;
}
async function loadMatches(){
  const ms = await api('/api/matches');
  $('#match-list').innerHTML = ms.length ? ms.map(m=>matchRow(m,false)).join('')
    : `<div class="empty">No matches yet.</div>`;
}

/* ---------- player modal ---------- */
function openPlayer(p){
  $('#player-modal-title').textContent = p?'Edit Player':'Add Player';
  $('#p-id').value = p?p.id:'';
  $('#p-name').value = p?p.name:'';
  $('#p-nick').value = p?(p.nickname||''):'';
  $('#p-role').value = p?p.role:'Member';
  $('#p-apa').value = p?(p.apa_id||''):'';
  $('#p-sl8').value = p&&p.sl8!=null?p.sl8:'';
  $('#p-sl9').value = p&&p.sl9!=null?p.sl9:'';
  $('#p-w8').value = p?(p.wins8||0):0;
  $('#p-p8').value = p?(p.played8||0):0;
  $('#p-w9').value = p?(p.wins9||0):0;
  $('#p-p9').value = p?(p.played9||0):0;
  $('#p-notes').value = p?(p.notes||''):'';
  $('#player-modal').classList.add('open');
}
async function savePlayer(){
  const id = $('#p-id').value;
  const body = {name:$('#p-name').value.trim(), nickname:$('#p-nick').value.trim(),
    role:$('#p-role').value, apa_id:$('#p-apa').value.trim(),
    sl8:$('#p-sl8').value, sl9:$('#p-sl9').value,
    wins8:$('#p-w8').value, played8:$('#p-p8').value,
    wins9:$('#p-w9').value, played9:$('#p-p9').value,
    notes:$('#p-notes').value.trim()};
  if(!body.name){ $('#p-name').focus(); return; }
  await api(id?`/api/players/${id}`:'/api/players',
    {method:id?'PUT':'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  closeModal('player-modal'); loadRoster();
}
async function delPlayer(id){
  if(!confirm('Remove this player from the active roster?'))return;
  await fetch(`/api/players/${id}`,{method:'DELETE'}); loadRoster();
}

/* ---------- match modal ---------- */
function openMatch(m){
  $('#match-modal-title').textContent = m?'Edit Match':'Add Match';
  $('#m-id').value = m?m.id:'';
  $('#m-date').value = m?m.date:new Date().toISOString().slice(0,10);
  $('#m-fmt').value = m?m.format:'8';
  $('#m-opp').value = m?m.opponent:'';
  $('#m-home').value = m?String(m.home):'1';
  $('#m-status').value = m?m.status:'scheduled';
  $('#m-tp').value = m?m.team_points:0;
  $('#m-op').value = m?m.opp_points:0;
  $('#m-notes').value = m?(m.notes||''):'';
  $('#match-modal').classList.add('open');
}
async function saveMatch(){
  const id = $('#m-id').value;
  const body = {date:$('#m-date').value, format:$('#m-fmt').value, opponent:$('#m-opp').value.trim(),
    home:+$('#m-home').value, status:$('#m-status').value,
    team_points:$('#m-tp').value, opp_points:$('#m-op').value, notes:$('#m-notes').value.trim()};
  if(!body.opponent || !body.date){ $('#m-opp').focus(); return; }
  await api(id?`/api/matches/${id}`:'/api/matches',
    {method:id?'PUT':'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  closeModal('match-modal'); loadMatches(); loadDash();
}
async function delMatch(id){
  if(!confirm('Delete this match?'))return;
  await fetch(`/api/matches/${id}`,{method:'DELETE'}); loadMatches(); loadDash();
}
function closeModal(id){ $('#'+id).classList.remove('open'); }
document.querySelectorAll('.modal-bg').forEach(bg=>bg.addEventListener('click',e=>{
  if(e.target===bg) bg.classList.remove('open'); }));

/* ---------- race calculator ---------- */
function fillCalcLevels(){
  const fmt = $('#c-fmt').value;
  const lo = fmt==='8'?2:1, hi = fmt==='8'?7:9;
  const opts = [];
  for(let i=lo;i<=hi;i++) opts.push(`<option value="${i}">${i}</option>`);
  $('#c-a').innerHTML = opts.join(''); $('#c-b').innerHTML = opts.join('');
  $('#c-a').value = Math.min(4,hi); $('#c-b').value = Math.min(4,hi);
}
async function runCalc(){
  const fmt=$('#c-fmt').value, a=$('#c-a').value, b=$('#c-b').value;
  const r = await api(`/api/race?format=${fmt}&a=${a}&b=${b}`);
  $('#c-you').textContent = r.you; $('#c-opp').textContent = r.opp;
}
['#c-fmt','#c-a','#c-b'].forEach(s=>$(s).addEventListener('change',()=>{
  if(s==='#c-fmt') fillCalcLevels(); runCalc();
}));

/* ============================================================
   LINEUP SUGGESTION ENGINE
   ============================================================ */
let luPlayers = [];              // roster cache
let luAvail = new Set();          // ids marked available tonight
let luLocked = new Set();         // ids locked into every lineup

function luFmt(){ return $('#lu-fmt').value; }
function luSlKey(){ return luFmt()==='8'?'sl8':'sl9'; }
function luPctKey(){ return luFmt()==='8'?'winPct8':'winPct9'; }

async function loadLineup(){
  luPlayers = await api('/api/players');
  // default: everyone who can play this format is available
  resetAvailability();
  renderLuPool();
  renderOppInputs();
  $('#lu-result').innerHTML =
    `<div class="empty">Mark who's here, add the opponent's five, then press <b>Generate Lineups</b>.</div>`;
}
function resetAvailability(){
  const k = luSlKey();
  luAvail = new Set(luPlayers.filter(p=>p[k]!=null).map(p=>p.id));
  luLocked = new Set();
}
function eligible(){ const k=luSlKey(); return luPlayers.filter(p=>p[k]!=null); }

function renderLuPool(){
  const k = luSlKey(), pk = luPctKey();
  const list = eligible();
  const availCount = list.filter(p=>luAvail.has(p.id)).length;
  $('#lu-availcount').textContent = `${availCount} available · ${luLocked.size} locked`;
  $('#lu-pool').innerHTML = list.length ? list.map(p=>{
    const on = luAvail.has(p.id), locked = luLocked.has(p.id);
    return `<div class="lu-p ${on?'on':'off'} ${locked?'locked':''}">
      <div class="lu-p-top">
        <div class="lu-p-name">${esc(p.nickname||p.name)}</div>
        <div class="lu-p-sl">SL ${slOr(p[k])}</div>
      </div>
      <div class="lu-p-meta">${pctOr(p[pk])}${p['played'+luFmt()]?` · ${p['wins'+luFmt()]}/${p['played'+luFmt()]}`:' · no data'}</div>
      <div class="lu-p-btns">
        <button class="chip ${on?'chip-on':''}" onclick="toggleAvail(${p.id})">${on?'✓ Here':'Out'}</button>
        <button class="chip ${locked?'chip-lock':''}" onclick="toggleLock(${p.id})" title="Lock into every lineup">${locked?'🔒 Locked':'Lock'}</button>
      </div>
    </div>`;
  }).join('') : `<div class="empty">No players have a ${luFmt()}-Ball skill level yet. Add SLs on the Roster tab.</div>`;
}
function toggleAvail(id){
  if(luAvail.has(id)){ luAvail.delete(id); luLocked.delete(id); }
  else luAvail.add(id);
  renderLuPool();
}
function toggleLock(id){
  if(luLocked.has(id)){ luLocked.delete(id); }
  else { if(luLocked.size>=5){ alert('You can lock at most 5 players.'); return; }
         luLocked.add(id); luAvail.add(id); }
  renderLuPool();
}

function renderOppInputs(){
  const max = luFmt()==='8'?7:9, min = luFmt()==='8'?2:1;
  let rows = '';
  for(let i=0;i<5;i++){
    rows += `<div class="opp-row">
      <input id="opp-n${i}" placeholder="Opponent ${i+1} name" value="${esc(($('#opp-n'+i)&&$('#opp-n'+i).value)||'')}">
      <input id="opp-s${i}" type="number" min="${min}" max="${max}" placeholder="SL"
        value="${esc(($('#opp-s'+i)&&$('#opp-s'+i).value)||'')}" class="opp-sl">
    </div>`;
  }
  $('#opp-inputs').innerHTML = rows;
}

async function generateLineups(){
  const opponents = [];
  for(let i=0;i<5;i++){
    const n = ($('#opp-n'+i)?.value||'').trim();
    const s = ($('#opp-s'+i)?.value||'').trim();
    if(n || s) opponents.push({name:n, sl:s});
  }
  $('#lu-result').innerHTML = `<div class="empty">Crunching legal lineups…</div>`;
  const r = await api('/api/lineup/suggest', {method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ format:luFmt(),
      availableIds:[...luAvail], lockedIds:[...luLocked], opponents })});
  renderSuggestions(r);
}

function probBar(pct){
  const color = pct>=60?'#7fe0a0':pct>=45?'var(--brass-hi)':'#e88';
  return `<div class="pbar"><div class="pbar-fill" style="width:${pct}%;background:${color}"></div>
    <span class="pbar-num">${pct}%</span></div>`;
}

function renderSuggestions(r){
  if(!r.suggestions || !r.suggestions.length){
    $('#lu-result').innerHTML = `<div class="empty">${esc(r.note||'No legal lineup found from the available pool.')}</div>`;
    return;
  }
  const fmt = r.format;
  const head = `<div class="bar" style="margin-bottom:10px">
    <div class="pl-name" style="font-size:1.2rem">${r.suggestions.length} suggested lineup${r.suggestions.length>1?'s':''}</div>
    <span class="pill">${r.hasOpponents?'matchup analysis on':'add opponent for matchups'}</span></div>`;

  const cards = r.suggestions.map(s=>{
    const cap = fmt==='8' ? `${s.total_sl} / 23` : `${s.seniors}/2 seniors`;
    const capOk = s.valid;
    const players = s.players.map(p=>`<span class="badge"><span class="dot"></span>${esc(p.nickname||p.name)} · SL ${slOr(p.sl)}${p.winPct!=null?` · ${p.winPct}%`:''}</span>`).join('');
    const mt = s.matchups ? `<div class="mt-wrap">${s.matchups.map(m=>`
        <div class="mt-row">
          <div class="mt-side">${esc(m.our.nickname||m.our.name)} <span class="mt-sl">SL${m.our.sl}</span></div>
          <div class="mt-mid">
            ${m.winProb!=null?probBar(m.winProb):`<span class="pill">opp SL unknown</span>`}
            ${m.ourRace!=null?`<div class="mt-race">race ${m.ourRace}–${m.oppRace}</div>`:''}
          </div>
          <div class="mt-side mt-opp">${m.opp?esc(m.opp.name):'—'} ${m.opp&&m.opp.sl!=null?`<span class="mt-sl">SL${m.opp.sl}</span>`:''}</div>
        </div>
        <div class="mt-note">${esc(m.note)}</div>`).join('')}</div>` : '';

    return `<div class="card felt lu-card" style="border-color:${s.rank===1?'var(--brass)':'var(--line)'}">
      <div class="lu-card-head">
        <div class="lu-rank">${s.rank===1?'★ BEST':'#'+s.rank}</div>
        <div class="lu-prob">
          <div class="lu-prob-n">${s.teamWinProb}%</div>
          <div class="lu-prob-l">team win outlook</div>
        </div>
        <div class="lu-cap ${capOk?'ok':'bad'}">${capOk?'✓':'✕'} ${cap}</div>
      </div>
      <div class="lu-strat">${esc(s.strategic_note)}</div>
      <div class="lu-players">${players}</div>
      ${mt}
    </div>`;
  }).join('');

  $('#lu-result').innerHTML = head + cards +
    (r.note ? `<p class="section-sub" style="margin-top:12px">${esc(r.note)}</p>` : '');
}

$('#lu-fmt').addEventListener('change',()=>{ resetAvailability(); renderLuPool(); renderOppInputs(); });

/* ---------- learn page ---------- */
async function loadLearn(){
  const d = await api('/api/learn');
  $('#learn-videos').innerHTML = d.videos.map(v=>`
    <a class="card" href="${esc(v.url)}" target="_blank" rel="noopener"
       style="text-decoration:none;color:inherit;display:block">
      <div class="pl-head">
        <div class="pl-name" style="font-size:1.08rem">${esc(v.title)}</div>
        <span class="role-tag">${esc(v.tag)}</span>
      </div>
      <p class="section-sub" style="margin:8px 0 6px">${esc(v.desc)}</p>
      <div class="pl-nick">▶ ${esc(v.by)}</div>
    </a>`).join('');
  $('#learn-rules').innerHTML = d.rules.map(r=>`
    <div class="card"><div class="pl-name" style="font-size:1.05rem;color:var(--brass-hi)">${esc(r.t)}</div>
    <p class="section-sub" style="margin:8px 0 0">${esc(r.d)}</p></div>`).join('');
  $('#learn-links').innerHTML = d.links.map(l=>
    `<a class="btn ghost" href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)} ↗</a>`).join('');
}

/* ---------- boot ---------- */
(async function(){
  const t = await api('/api/team');
  $('#team-foot').textContent = `${t.venue} · ${t.night}`;
  fillCalcLevels(); runCalc();
  loadDash(); loadRoster(); loadMatches();
})();
