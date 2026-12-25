
const VERSION = '26.12.25-1';

// Historie aus der Excel (Blatt „Daten“); u:1 = Datum in der Excel leer (Datum der Vorzeile übernommen)
let HIST = [];   // Historie und Dienstplan kommen aus dem privaten Daten-Repo (stammdaten.json)
// Kategorien aus der Excel (Blatt „Berechnung“)
const KATLIST = {"Hilfeleistungen":["H1 PEin","H2 BAB","H1","H0","H1 Oel","H2 PAbst","H0 Oel","H0 TieR1","H1 GerucH","H2","H2 PKlemm","H2 PKlemm BAB","H0 Eingleis","H0 GerucH","H0 LogistiK","H0 RHS","H0 TieR2","H0 VsicH","H1 LüfteR1","H1 OelWass","H1 Wass","H10","H11","H12","H13","H2 EleK","H2 GasGeR","H2 LKW","H2 LüfteR2","H2 OelWass","H2 PWass","H2 SchifF1","H3","H3 Bus","H3 Einst","H3 GefahR1","H3 PZug","H3 Tiefbau","H3 Zug 1","H4","H4 Gas","H4 SchifF2","H4 Tunnel","H4 Zug 2","H5","H5 GefahR2","H5 Radioaktiv","H6","H7","H8","H9"],"Feuer":["F1 Klein","F1 MC","F1 PM","F2 Wohn","F1 M","F2 Huett","F1","F2 M","F2 BAB","F3 WohnY","F2","F2 KelleR","F2 MC","F2 Tunnel 1","F4","F10","F11","F12","F13","F2 DacH","F2 EleK","F2 Flug 1","F2 Gas 1","F2 LKW","F2 MU","F2 SchifF1","F2 WalD1","F2 Zug 1","F3","F3 DacHY","F3 KelleRY","F3 Y","F4 Gas 2","F4 GefahR","F4 Hochhaus","F4 SchifF2","F4 Y","F4 Zug 2","F5","F5 SchifFGefahR","F6","F6 Flug 2","F6 WalD2","F7","F8","F8 Tunnel 2","F9"],"Rettungsdienst":["R1","R0","R2","R2 KinD","MANV 10","SR","KAdiP","K","KAuswt","KFern","KInfekt","KMedtR0","KMedtR1","KTermin","MANV 100","MANV 1000","MANV 25","MANV 250","MANV 50","MANV 500","MANV 750","R0 AdiP","R0 Baby RTW","R0 Bereit","R0 HKLE","R0 InK","R1 AdiP","R1 Baby RTW","R1 Bereit","R1 InK","R2 Neonat","R2 SekundäR","R3","R3 BNF","R3 RTH","SN","Ü-MANV 10","Ü-MANV 100","Ü-MANV 1000","Ü-MANV 25","Ü-MANV 250","Ü-MANV 50","Ü-MANV 500","Ü-MANV 750"],"Sonderlagen":["D3","AtemICE","D1","D2","D4","Eigenunfall","Flugnot","H0 KatS","H1 Stromausfall","Mess 1","Mess 2","Mess 3","NFS","NZG","P0","P1","PSNV","SammR","SLG","SLR","TraghilF0","TraghilF1"],"Hilfsalarmierungen":["AB LWV","Akku","FwK","GABCZ","GDekonZ","IuK-GR","RSB","SchaKa","Verpfl 100","Verpfl 250","Verpfl 50","Verpfl 500","Verpfl 750","WasserVeR"]};

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let sayT = null;
const say = (t, c) => {
  const s = $('status');
  s.textContent = t; s.className = c || '';
  clearTimeout(sayT);
  if (t) sayT = setTimeout(() => { s.textContent = ''; }, c === 'err' ? 10000 : 5000);   // Erfolg nach 5 s weg, Fehler nach 10 s
};


const DEFAULT_REPO = 'DanielS1290/EinsaetzeBF_data';
const cfg = () => ({repo: DEFAULT_REPO, ...JSON.parse(localStorage.getItem('cfg') || '{}')});
const saveCfg = o => localStorage.setItem('cfg', JSON.stringify({...cfg(), ...o}));
const events = () => JSON.parse(localStorage.getItem('events') || '[]');
const saveEvents = e => localStorage.setItem('events', JSON.stringify(e.slice(-5000)));

const utf8b64 = s => btoa(unescape(encodeURIComponent(s)));
const heute = () => new Date().toLocaleDateString('sv-SE');
const zeit  = () => new Date().toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'});
const fmtD  = x => x.d.slice(8,10) + '.' + x.d.slice(5,7) + '.' + x.d.slice(0,4);
const dayNum = s => Math.floor(Date.UTC(+s.slice(0,4), +s.slice(5,7)-1, +s.slice(8,10)) / 86400000);
const numDay = n => new Date(n * 86400000).toISOString().slice(0,10);
const wdLabel = s => new Date(dayNum(s) * 86400000).toLocaleDateString('de-DE', {weekday:'short', timeZone:'UTC'}).replace('.','')
                     + '\u2003' + s.slice(8,10) + '.' + s.slice(5,7) + '.' + s.slice(0,4);

/* ---------- Kategorien ---------- */
const KATK = ['Hilfeleistungen','Feuer','Rettungsdienst','Sonderlagen','Hilfsalarmierungen','Sonstige'];
const KC = {Hilfeleistungen:'#3b82f6', Feuer:'#ef4444', Rettungsdienst:'#22c55e', Sonderlagen:'#f59e0b', Hilfsalarmierungen:'#a855f7', Sonstige:'#9ca3af'};
const STACK = ['Sonderlagen','Hilfeleistungen','Feuer','Hilfsalarmierungen','Sonstige','Rettungsdienst']; // Balken unten → oben (Legende umgekehrt)
const FUC = {ATF:'#A00000', ATM:'#E23636', WTF:'#0000E6', WTM:'#3076B6', RS:'#009E41', MA:'#ED7D31', STF:'#FFE600'};   // Diagramme (Dashboard)
const FUT = {ATF:'#E23636', ATM:'#E23636', WTF:'#3076B6', WTM:'#3076B6', RS:'#22c55e', MA:'#ED7D31', STF:'#FFE600'};   // Schrift auf Erfassen und Dienste
const FUNKTIONEN = ['MA','ATF','ATM','WTF','WTM','STF','RS'];
const FAHRZEUGE = ['HLF','DLK','RTW','E-RTW','KLAF','GW-AS1'];
const fuCol = f => FUT[f] || '#9ca3af';
const fuChart = f => FUC[f] || '#9ca3af';
const fzCol = f => f === 'HLF' ? '#ef4444' : f === 'RTW' ? '#22c55e' : f === 'DLK' ? '#fbbf24' : '#ffffff';
const PAL = ['#3b82f6','#ef4444','#22c55e','#f59e0b','#a855f7','#f97316','#14b8a6','#9ca3af','#ec4899','#818cf8','#34d399','#fb923c'];
const SHADES = {
  blau: ['#1d4ed8','#2563eb','#3b82f6','#60a5fa','#93c5fd'],
  rot:  ['#b91c1c','#dc2626','#ef4444','#f87171','#fca5a5'],
  gruen:['#15803d','#16a34a','#22c55e','#4ade80','#86efac']
};
const KAT = {};
for (const k in KATLIST) KATLIST[k].forEach(s => KAT[s.trim().toLowerCase()] = k);
function kat(st){
  const t = st.trim().toLowerCase();
  if (KAT[t]) return KAT[t];
  if (/^h/.test(t)) return 'Hilfeleistungen';
  if (/^f/.test(t)) return 'Feuer';
  if (/^(r|m|sr|k)/.test(t)) return 'Rettungsdienst';
  return 'Sonstige';
}

const stCol = s => { const g = kat(s); return g === 'Feuer' ? KC.Feuer : g === 'Hilfeleistungen' ? KC.Hilfeleistungen : g === 'Rettungsdienst' ? KC.Rettungsdienst : KC.Sonderlagen; };

/* ---------- Daten zusammenführen: Excel-Historie + lokale Einträge ---------- */
function alleDienste(){
  const evs = events(), korr = {};
  evs.forEach(k => { if (k.type === 'korr') korr[k.ref] = k; });
  const out = [];
  HIST.forEach(h => {
    const ref = h.d + '|' + h.f + '|' + h.fu, k = korr[ref];
    if (!k) out.push({...h, src:'x', ref});
    else if (!k.art && !k.del) out.push({...h, d:k.datum, w:k.wache, f:k.fahrzeug, fu:k.funktion, e:k.einsaetze, schicht:k.schicht || '', src:'x', ref});
  });
  let cur = null;
  for (const ev of evs) {
    if (ev.type === 'dienst') {
      cur = {d:ev.datum, w:ev.wache, f:ev.fahrzeug, fu:ev.funktion, e:[], schicht:ev.schicht || '', src:'l', id:ev.id, sent:ev.sent};
      out.push(cur);
    } else if (ev.type === 'einsatz' && cur) {
      cur.e.push(ev.stichwort.trim());
    }
  }
  return out;
}
let dienstSel = null, wDienst = null;   // gewählter lokaler Dienst (id), wenn am Tag mehrere existieren
const SEPT = '\u00a0 · \u00a0';
const SUN = '<svg class="ic" viewBox="0 0 12 12" width="11" height="11" aria-label="Tag"><circle cx="6" cy="6" r="2.6" fill="currentColor"/><path d="M6 .8v1.4M6 9.8v1.4M.8 6h1.4M9.8 6h1.4M2.3 2.3l1 1M8.7 8.7l1 1M9.7 2.3l-1 1M3.3 8.7l-1 1" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" fill="none"/></svg>';
const MOON = '<svg class="ic" viewBox="0 0 12 12" width="11" height="11" aria-label="Nacht"><path d="M9.5 7.6A4.2 4.2 0 0 1 4.4 2.5 4.2 4.2 0 1 0 9.5 7.6Z" fill="currentColor"/></svg>';
const H24 = '<span class="ic t24" aria-label="24 Stunden">24</span>';
const schichtIcon = t => t === 'tag' ? SUN : t === 'nacht' ? MOON : '';
const autoSchicht = () => { const h = new Date().getHours(); return h >= 7 && h < 19 ? 'tag' : 'nacht'; };
// Senkrechter Schieber (hoch/runter wischen); Antippen schaltet weiter. Punkte rechts in der Farbe des Textes
function makeWheel(host, onChange){
  host.className = 'wheel';
  host.innerHTML = '<div class="ws"></div><div class="wdots"></div>';
  const sc = host.firstElementChild, dd = host.lastElementChild;
  let list = [], cur = 0, want = 0, t = 0, key = '', live = 0, quiet = false, qt = 0;
  const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(25); } catch(e){} };
  const dots = () => {
    const n = list.length, MAX = 7;
    let a = 0, b = n;
    if (n > MAX) { a = Math.min(Math.max(cur - 3, 0), n - MAX); b = a + MAX; }
    dd.style.color = (list[cur] && list[cur].c) || '#fff';
    dd.innerHTML = Array.from({length: b - a}, (_, k) => { const i = a + k, edge = n > MAX && ((k === 0 && a > 0) || (k === MAX - 1 && b < n)); return `<i class="${i === cur ? 'on' : ''}${edge ? ' sm' : ''}"></i>`; }).join('');
    dd.hidden = n < 2;
  };
  const apply = () => { if (sc.clientHeight) { quiet = true; clearTimeout(qt); qt = setTimeout(() => { quiet = false; }, 250); live = want; sc.scrollTop = want * sc.clientHeight; } };
  sc.addEventListener('scroll', () => {
    if (!quiet) { const l = Math.max(0, Math.min(list.length - 1, Math.round(sc.scrollTop / (sc.clientHeight || 1)))); if (l !== live) { live = l; buzz(); } }
    clearTimeout(t);
    t = setTimeout(() => {
      const i = Math.max(0, Math.min(list.length - 1, Math.round(sc.scrollTop / (sc.clientHeight || 1))));
      if (i !== cur) { cur = want = i; dots(); onChange(list[i].v); }
    }, 90);
  }, {passive:true});
  sc.addEventListener('click', () => { if (list.length < 2) return; sc.scrollTo({top:((cur + 1) % list.length) * sc.clientHeight, behavior:'smooth'}); });
  if (window.ResizeObserver) new ResizeObserver(apply).observe(host);
  return {
    setItems(items){
      const k = items.map(i => i.v + '§' + i.h).join('|');
      if (k === key) return;
      key = k; list = items; cur = want = 0;
      sc.innerHTML = items.map(i => `<div class="wi"${i.c ? ` style="color:${i.c}"` : ''}>${i.h}</div>`).join('');
      dots(); apply();
    },
    set(v){ const i = Math.max(0, list.findIndex(x => x.v === v)); cur = want = i; dots(); apply(); }
  };
}
const wacheItems = () => wachenListe().map(w => ({v:String(w), h:String(w)}));
const fzItems = () => FAHRZEUGE.map(f => ({v:f, h:f, c:fzCol(f)}));
const fuItems = f => fuFor(f).map(u => ({v:u, h:u, c:fuCol(u)}));
const abwItems = () => [{v:'', h:'nein'}, ...ABW.map(a => ({v:a, h:a, c:abwCol(a)}))];
const schichtItems = () => [{v:'24', h:H24}, {v:'tag', h:SUN}, {v:'nacht', h:MOON}];   // oben 24 (ganzer Tag, ohne Wirkung auf die Dienste-Liste), Mitte Sonne, unten Mond
// Schicht eines Dienstes: eigene Festlegung, sonst bei genau zwei Diensten am Tag erster = Tag, zweiter = Nacht
const schichtVon = (x, list) => { const d = list.filter(y => !y.art); return (x.schicht === 'tag' || x.schicht === 'nacht' ? x.schicht : '') || (d.length === 2 ? (d.indexOf(x) === 0 ? 'tag' : 'nacht') : ''); };
// Anzeigereihenfolge: Nacht oben, Tag unten (aktuellster oben)
const schichtOrdnung = list => list.slice().reverse().sort((a, b) => (!a.art && schichtVon(a, list) === 'nacht' ? 0 : 1) - (!b.art && schichtVon(b, list) === 'nacht' ? 0 : 1));
const schichtName = (x, list) => { const t = schichtVon(x, list); return t === 'tag' ? 'Tag' : t === 'nacht' ? 'Nacht' : (list.indexOf(x) + 1) + '.'; };
const dienstLabel = (x, list, html) => html
  ? `${schichtName(x, list)}${SEP}FRW ${esc(x.w)}${SEP}<span style="color:${fzCol(x.f)}">${esc(x.f)}</span>${SEP}<span style="color:${fuCol(x.fu)}">${esc(x.fu)}</span>`
  : [schichtName(x, list), 'FRW ' + x.w, x.f, x.fu].join(SEPT);
const lokaleFuer = d => alleDienste().filter(x => x.src === 'l' && x.d === d);
const dienstFuer = d => {
  const l = lokaleFuer(d), h = new Date().getHours();
  const tag = l.length > 1 && d === aktuellerDienst() && h >= 7 && h < 19;   // 07–19 Uhr: Tag, danach Nacht
  return l.find(x => x.id === dienstSel) || (tag ? (l.find(x => x.schicht === 'tag') || l[0]) : (l.find(x => x.schicht === 'nacht') || l[l.length-1])) || null;
};

/* ---------- Diagramme (SVG, ohne Bibliotheken) ---------- */
const lum = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
const txtOn = c => lum(c) > 0.62 ? '#1b1c20' : '#ffffff';
const lighten = c => { const n = parseInt(c.slice(1), 16), m = v => Math.round(v + (255 - v) * 0.4); return `rgb(${m(n >> 16 & 255)},${m(n >> 8 & 255)},${m(n & 255)})`; };
const _cv = document.createElement('canvas').getContext('2d');
const tw = (s, fs, bold) => { if (!_cv) return String(s).length * fs * (bold ? 0.6 : 0.56); _cv.font = `${bold ? 700 : 400} ${fs}px Rubik, sans-serif`; return _cv.measureText(String(s)).width; };

function donut(items, cols, stack){
  items = items.filter(i => i[1] > 0);
  const tot = items.reduce((a,i) => a + i[1], 0);
  if (!tot) return '<div class="mut">Keine Daten</div>';
  const R=74, r=44, cx=80, cy=80;
  let a0 = -Math.PI/2, svg = '';
  const p = (a,rad) => [cx + rad*Math.cos(a), cy + rad*Math.sin(a)];
  items.forEach((it,i) => {
    const col = it[2] || PAL[i % PAL.length];
    const ang = it[1]/tot*2*Math.PI, a1 = a0 + ang;
    if (items.length === 1) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="${col}" stroke-width="${R-r}"/>`;
    } else {
      const big = ang > Math.PI ? 1 : 0;
      const [x0,y0]=p(a0,R), [x1,y1]=p(a1,R), [x2,y2]=p(a1,r), [x3,y3]=p(a0,r);
      svg += `<path d="M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${big} 0 ${x3} ${y3}Z" fill="${col}" stroke="#1e2026" stroke-width="1.5"/>`;
    }
    a0 = a1;
  });
  const legend = items.map((it,i) => stack
    ? `<div class="lg st"><i style="background:${it[2] || PAL[i % PAL.length]}"></i><div class="lt"><span>${esc(it[0])}</span> <small>${fmt(it[1])} · ${(it[1]/tot*100).toFixed(0)}%</small></div></div>`
    : `<div class="lg"><i style="background:${it[2] || PAL[i % PAL.length]}"></i><span>${esc(it[0])}</span><b>${fmt(it[1])}</b><em>${(it[1]/tot*100).toFixed(0)}%</em></div>`).join('');
  return `<div class="dn"><svg viewBox="0 0 160 160" width="260" height="260">${svg}
    <text x="80" y="82" text-anchor="middle" fill="#fff" font-size="24" font-weight="800">${fmt(tot)}</text>
    <text x="80" y="98" text-anchor="middle" fill="#9a9ca4" font-size="9">gesamt</text></svg>
    <div class="legend${cols === 2 ? ' l2' : ''}${stack ? ' l2s' : ''}"${cols === 2 ? ` style="grid-template-rows:repeat(${Math.ceil(items.length/2)},auto)"` : ''}>${legend}</div></div>`;
}

function hbars(items, shades){
  if (!items.length) return '<div class="mut">Keine Daten</div>';
  const m = Math.max(1, ...items.map(i => i[1]));
  return items.map((it,i) =>
    `<div class="hb"><span>${esc(it[0])}</span><div><u style="width:${it[1]/m*100}%;background:${shades[i % shades.length]}"></u></div><b>${it[1]}</b></div>`).join('');
}

function yearChart(rows){
  if (!rows.length) return '<div class="mut">Keine Daten</div>';
  const W=340, H=210, pl=6, pb=24, pt=18, n=rows.length;
  const mx = Math.max(1, ...rows.map(r => r.tot));
  const step = (W - 2*pl)/n, bw = Math.min(38, step*0.64);
  let s = '';
  rows.forEach((r,i) => {
    const x = pl + i*step + (step - bw)/2;
    let y = H - pb;
    STACK.forEach(k => {
      const v = r.k[k] || 0; if (!v) return;
      const h = v/mx*(H - pb - pt); y -= h;
      s += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${KC[k]}"/>`;
    });
    s += `<text x="${x+bw/2}" y="${y-4}" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">${r.tot}</text>`;
    s += `<text x="${x+bw/2}" y="${H-8}" text-anchor="middle" fill="#9a9ca4" font-size="11">${r.j}</text>`;
  });
  const used = STACK.slice().reverse().filter(k => rows.some(r => r.k[k]));   // Legende wie die Balken: oben → unten
  const legend = used.map(k => `<div class="lg"><i style="background:${KC[k]}"></i><span>${k}</span></div>`).join('');
  const tab = '' && '<table><tr><th>Jahr</th><th>Dienste</th><th>Einsätze</th><th>Ø/Dienst</th></tr>' +
    rows.map(r => `<tr><td>${r.j}</td><td>${r.dn}</td><td>${r.tot}</td><td>${r.dn ? (r.tot/r.dn).toFixed(2) : '–'}</td></tr>`).join('') + '</table>';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg><div class="legend l2" style="margin-top:8px;grid-template-rows:repeat(${Math.ceil(used.length/2)},auto)">${legend}</div>${tab}`;
}

/* ---------- Dashboard ---------- */
const sorted = o => Object.entries(o).sort((a,b) => b[1]-a[1] || String(a[0]).localeCompare(String(b[0])));

/* ---------- Tage: ein Dienst = 24 h; Zeilen ohne Datum sind die zweite Hälfte (2 × 12 h) des Tages davor ---------- */
function tage(){
  const out = [];
  for (const x of alleDienste()) {
    const l = out[out.length-1];
    if (l && (x.u || (!l.rows[0].u && l.d === x.d))) l.rows.push(x);
    else out.push({d:x.d, rows:[x]});
  }
  for (let i = out.length - 1; i > 0; i--) {   // zweite Schicht desselben Tages (z. B. nachträglich lokal erfasst) zu einem Tag zusammenfassen
    const j = out.findIndex(o => o.d === out[i].d && !o.rows[0].u && !out[i].rows[0].u);
    if (j >= 0 && j < i) { out[j].rows.push(...out[i].rows); out.splice(i, 1); }
  }
  out.forEach(t => { t.n = t.rows.length; t.ein = t.rows.reduce((a,x) => a + x.e.length, 0); });
  return out;
}
const fmt  = n => { const r = Math.round(n*10)/10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
const fmt1 = n => (Math.round(n*10)/10).toFixed(1);
const MON = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
const WTN = ['Mo','Di','Mi','Do','Fr','Sa','So'];
const wdIdx = d => (new Date(dayNum(d) * 86400000).getUTCDay() + 6) % 7;   // Mo = 0
const fmtKurz = d => d.slice(8,10) + '.' + d.slice(5,7) + '.' + d.slice(2,4);
const fmtDat = d => d.slice(8,10) + '.' + d.slice(5,7) + '.' + d.slice(0,4);

let jahrSel = '';
function renderDash(){
  const all = tage();
  const jahre = [...new Set(all.map(t => t.d.slice(0,4)))].sort().reverse();
  if (jahrSel && !jahre.includes(jahrSel)) jahrSel = '';
  $('jlab').textContent = jahrSel || 'Alle Jahre';
  { const l = dashJahre(), i = l.indexOf(jahrSel); $('jzur').disabled = i <= 0; $('jvor').disabled = i >= l.length - 1; }
  const jr = jahrSel, TG = all.filter(t => !jr || t.d.slice(0,4) === jr);

  const kc = {}, st = {}, wa = {}, fu = {}, efu = {};
  let ein = 0;
  for (const t of TG) {
    const wt = 1 / t.n;                       // geteilter Dienst: je Hälfte 0,5
    for (const x of t.rows) {
      wa[x.w] = (wa[x.w]||0) + wt;
      fu[x.fu] = (fu[x.fu]||0) + wt;
      efu[x.fu] = (efu[x.fu]||0) + x.e.length;
      for (const s of x.e) {
        ein++;
        const k = kat(s);
        kc[k] = (kc[k]||0) + 1;
        st[k] = st[k] || {};
        st[k][s] = (st[k][s]||0) + 1;
      }
    }
  }
  $('kpis').innerHTML = [
    [TG.length, 'Dienste'], [ein, 'Einsätze'], [TG.length ? (ein/TG.length).toFixed(2) : '–', 'Ø pro Dienst']
  ].map(k => `<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');

  $('c-kat').innerHTML = donut(KATK.map(k => [k, kc[k]||0, KC[k]]), 2, true);

  const yr = {};
  for (const t of all) {
    const j = t.d.slice(0,4);
    yr[j] = yr[j] || {j, tot:0, dn:0, k:{}};
    yr[j].dn++;
    for (const x of t.rows) for (const s of x.e) { const k = kat(s); yr[j].k[k] = (yr[j].k[k]||0) + 1; yr[j].tot++; }
  }
  $('c-jahr').innerHTML = yearChart(Object.values(yr).sort((a,b) => a.j.localeCompare(b.j)));

  const top = (k, id, hid, name, shades) => {
    $(hid).textContent = `TOP 5 ${name}`;
    $(id).innerHTML = hbars(sorted(st[k] || {}).slice(0,5), shades);
  };
  top('Hilfeleistungen','c-th','h-th','Hilfeleistungen', SHADES.blau);
  top('Feuer','c-tf','h-tf','Feuer', SHADES.rot);
  top('Rettungsdienst','c-tr','h-tr','Rettungsdienst', SHADES.gruen);

  $('c-w').innerHTML  = donut(sorted(wa).map(e => ['FRW ' + e[0], e[1]]), 2);
  $('c-fu').innerHTML = donut(sorted(fu).map(e => [e[0], e[1], fuChart(e[0])]), 2);
  $('c-efu').innerHTML = donut(sorted(efu).map(e => [e[0], e[1], fuChart(e[0])]), 2);
}

/* ---------- Statistik ---------- */
function colChart(items){
  const W = 340, H = 190, pl = 4, pb = 36, pt = 20, n = items.length;
  const mx = Math.max(0.0001, ...items.map(i => i.v));
  const step = (W - 2*pl) / n, bw = Math.min(34, step * 0.62);
  let s = '';
  items.forEach((it,i) => {
    const x = pl + i*step + (step - bw)/2, h = it.v / mx * (H - pb - pt), y = H - pb - h;
    s += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(h,0)}" rx="3" fill="${it.c || '#3b82f6'}"/>`;
    s += `<text x="${x+bw/2}" y="${y-5}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">${fmt1(it.v)}</text>`;
    s += `<text x="${x+bw/2}" y="${H-pb+14}" text-anchor="middle" fill="#9a9ca4" font-size="10.5">${esc(it.l)}</text>`;
    if (it.s) s += `<text x="${x+bw/2}" y="${H-pb+26}" text-anchor="middle" fill="#6b6d75" font-size="9">${esc(it.s)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg>`;
}

const HEAT = ['#3d4150','#fde047','#f5b23f','#ed8337','#e4552e','#dc2626'];   // 0 Einsätze (Dienst) → 5 und mehr: aufsteigend bis Rot
const YC = ['#64748b','#a78bfa','#2dd4bf','#facc15','#3b82f6','#f97316','#ef4444','#ec4899'];
const jvState = {mode:'ytd', hide:new Set()};

function heatmap(year, all){
  const m = {};
  all.filter(t => t.d.slice(0,4) === year).forEach(t => m[t.d] = t.ein);
  const W = 340, pl = 26, cw = (W - pl - 2) / 31, rh = 14, H = 12 * rh + 22;
  let s = '';
  for (let d = 1; d <= 31; d += (d === 1 ? 4 : 5)) s += `<text x="${pl + (d-0.5)*cw}" y="9" text-anchor="middle" fill="#6b6d75" font-size="8.5">${d}</text>`;
  for (let mo = 0; mo < 12; mo++) {
    const y = 16 + mo * rh;
    s += `<text x="${pl-5}" y="${y+10}" text-anchor="end" fill="#9a9ca4" font-size="9.5">${MON[mo]}</text>`;
    const dim = new Date(Date.UTC(+year, mo+1, 0)).getUTCDate();
    for (let d = 1; d <= dim; d++) {
      const key = `${year}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const c = key in m ? HEAT[Math.min(m[key], 5)] : '#15161a';
      s += `<rect x="${pl + (d-1)*cw + 0.6}" y="${y}" width="${cw-1.2}" height="${rh-2.5}" rx="2" fill="${c}"/>`;
    }
  }
  const leg = ['kein Dienst', '0', '1', '2', '3', '4', '5+'].map((l,i) =>
    `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px;white-space:nowrap"><i style="width:11px;height:11px;border-radius:3px;display:inline-block;background:${i ? HEAT[i-1] : '#15161a'}"></i>${l}</span>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${s}</svg><div class="mut" style="margin-top:8px">Einsätze pro Dienst</div><div class="mut" style="margin-top:4px;line-height:1.9">${leg}</div>`;
}

function renderStat(){
  const all = tage();
  const jahre = [...new Set(all.map(t => t.d.slice(0,4)))].sort().reverse();
  const jr = jahrSel, asc = jahre.slice().reverse();
  const shown = jr ? [String(Number(jr) - 1), jr].filter(y => jahre.includes(y)) : asc;
  const ycol = y => YC[(asc.indexOf(y) + YC.length - Math.min(asc.length, YC.length)) % YC.length];

  /* Jahresvergleich: alle Jahre (oder gewähltes Jahr gegen Vorjahr), bis zum gleichen Tag oder ganze Jahre */
  const md = heute().slice(5), cut = jvState.mode === 'ytd' ? md : '12-31';
  document.querySelectorAll('#jv-seg button').forEach(b => {
    b.classList.toggle('on', b.dataset.m === jvState.mode);
    if (b.dataset.m === 'ytd') b.textContent = `bis ${md.slice(3,5)}.${md.slice(0,2)}.`;
  });
  const agg = y => {
    const r = {dn:0, ein:0, Feuer:0, TH:0, Rettungsdienst:0, Sonstige:0};
    all.filter(t => t.d.slice(0,4) === y && t.d.slice(5) <= cut).forEach(t => {
      r.dn++; r.ein += t.ein;
      t.rows.forEach(x => x.e.forEach(s => r[grpOf(kat(s))]++));
    });
    r.avg = r.dn ? r.ein / r.dn : 0;
    return r;
  };
  const D = shown.map(agg);
  const pct = (a,b) => a ? (b >= a ? '+' : '−') + Math.abs(Math.round((b-a)/a*100)) + '%' : '–';
  const rows = [['Dienste','dn'], ['Einsätze','ein'], ['Ø pro Dienst','avg'], ['Feuer','Feuer'], ['TH','TH'], ['Rettungsdienst','Rettungsdienst'], ['Sonstige','Sonstige']];
  const cell = (d,k) => k === 'avg' ? d.avg.toFixed(2) : d[k];
  $('s-jv').innerHTML = `<table class="jt"><tr><th></th>${shown.map(y => `<th>${y}</th>`).join('')}</tr>` +
    rows.map(([l,k]) => `<tr><td>${l}</td>${D.map(d => `<td${k === 'ein' ? ' style="font-weight:700"' : ''}>${cell(d,k)}</td>`).join('')}</tr>`).join('') +
    `<tr><td>ggü. Vorjahr</td>${D.map((d,i) => `<td>${i ? pct(D[i-1].ein, d.ein) : (jr && !jahre.includes(String(Number(shown[0]) - 1)) ? '–' : '–')}</td>`).join('')}</tr></table>` +
    '';

  /* Auswertungen im gewählten Zeitraum */
  const T = all.filter(t => !jr || t.d.slice(0,4) === jr);
  const dn = T.length, ein = T.reduce((a,t) => a + t.ein, 0);

  /* Wochentage und Monate: Ø Einsätze pro Dienst */
  const wt = WTN.map(() => ({dn:0, ein:0})), mm = MON.map(() => ({dn:0, ein:0}));
  T.forEach(t => { const a = wt[wdIdx(t.d)], b = mm[Number(t.d.slice(5,7)) - 1]; a.dn++; a.ein += t.ein; b.dn++; b.ein += t.ein; });
  $('s-wt').innerHTML = colChart(wt.map((o,i) => ({l:WTN[i], v:o.dn ? o.ein/o.dn : 0, s:o.dn + '×', c:'#3b82f6'})));
  $('s-mo').innerHTML = colChart(mm.map((o,i) => ({l:MON[i], v:o.dn ? o.ein/o.dn : 0, s:o.dn + '×', c:'#3b82f6'})));

  /* Einsätze pro Dienst (Verteilung), Farben wie im Kalender */
  const vt = [0,0,0,0,0,0];
  T.forEach(t => vt[Math.min(t.ein, 5)]++);
  const vmx = Math.max(1, ...vt);
  $('s-mf').innerHTML = vt.map((n,i) => {
    const lab = i === 0 ? 'keiner' : i === 5 ? '5 und mehr' : i === 1 ? '1 Einsatz' : i + ' Einsätze';
    return `<div class="hb" style="grid-template-columns:96px 1fr 70px"><span>${lab}</span><div><u style="width:${n/vmx*100}%;background:${HEAT[i]}"></u></div><b>${n}${dn ? ` · ${Math.round(n/dn*100)}%` : ''}</b></div>`;
  }).join('');

  /* Kalender: gewähltes Jahr, bei „Alle Jahre“ das neueste */
  const hy = jr || jahre[0];
  $('h-hm').textContent = hy ? `Heatmap ${hy}` : 'Heatmap';
  $('s-hm').innerHTML = hy ? heatmap(hy, all) : '<div class="mut">Keine Daten</div>';
}

/* ---------- Erfassen: Datum nach Dienstrhythmus (21-Tage-Zyklus Mo, Fr, So, Mi, Sa, Di, Do) ---------- */
const ZYK = [0,4,6,9,12,15,17];
const imZyklus = (n, r) => ZYK.includes(((n - r) % 21 + 21) % 21);
function rhythmPhase(){
  const ds = [...new Set(alleDienste().filter(x => !x.u).map(x => x.d))].sort();
  const last = ds.slice(-20);
  let ph = 11, best = -1;   // Phase = Montag-Rest mod 21 (4, 11 oder 18), aus den letzten Diensten bestimmt
  for (const r of [4, 11, 18]) {
    const s = last.filter(d => imZyklus(dayNum(d), r)).length;
    if (s > best) { best = s; ph = r; }
  }
  return ph;
}
function planTage(){   // Diensttage nach Rhythmus vom letzten Sonntag bis heute
  const ph = rhythmPhase(), t0 = dayNum(heute()), sun = t0 - ((wdIdx(heute()) + 1) % 7), out = [];
  for (let n = sun; n <= t0; n++) if (imZyklus(n, ph)) out.push(numDay(n));
  return out;
}
function schichten(){
  const ph = rhythmPhase();
  const out = [];
  for (let n = dayNum(heute()); out.length < 4 && n > dayNum(heute()) - 60; n--) if (imZyklus(n, ph)) out.push(numDay(n));
  return out;   // neuester zuerst
}

function naechsterDienst(){
  const ph = rhythmPhase();
  let n = dayNum(heute()) + 1;
  while (!imZyklus(n, ph)) n++;
  return numDay(n);
}
// Dienst läuft von 07:00 bis 07:00 des Folgetags: bis dahin bleibt der aktuelle Dienst im Datumsfeld, danach der nächste
// Tag mit Dienstfrei-Kürzel (RB, AGZ, U, AGU, AGF, BSF, RDF, K): gilt für den ganzen Tag, dort kommt kein neuer Dienst mehr dazu
const istFrei = d => freiTage().some(x => x.d === d && x.art) || alleDienste().some(x => x.d === d && (x.art || x.u));
function aktuellerDienst(){
  const ph = rhythmPhase(), now = new Date();
  let n = dayNum(heute()) - (now.getHours() < 7 ? 1 : 0);
  if (imZyklus(n, ph) && !istFrei(numDay(n))) return numDay(n);
  do n++; while (!imZyklus(n, ph) || istFrei(numDay(n)));
  return numDay(n);
}
const datumListe = () => [naechsterDienst(), ...schichten()];

let datumSel = null, datumCustom = false, wDatum = null;
const datumLab = d => wdLabel(d).replace('\u2003', '\u2009·\u2009') + (d === heute() ? '\u2009·\u2009heute' : '');
function datumKalender(){
  const i = $('ddatum');
  i.value = datumSel;
  try { i.showPicker(); } catch(e) { i.focus(); i.click(); }   // öffnet direkt die Monatsauswahl
}
function buildDatum(){
  const list = datumListe();
  if (!datumSel || (!datumCustom && !list.includes(datumSel))) { datumSel = aktuellerDienst() || list[0] || heute(); datumCustom = false; }
  if (!wDatum) wDatum = makeWheel($('dbtn'), v => {
    if (v === 'x') { datumKalender(); buildDatum(); }   // Rad springt zurück auf das gewählte Datum
    else { datumSel = v; datumCustom = false; buildDatum(); }
  });
  // langer Druck: Kalender für freie Datumswahl. Der Picker darf erst beim Loslassen öffnen (Touch gibt nur dort die nötige Nutzer-Aktivierung)
  let hold = false;
  const los = e => { if (hold) { hold = false; datumKalender(); } if (e.type === 'click' && Date.now() - gehalten < 900) e.stopImmediatePropagation(); };
  halten($('dbtn'), () => { hold = true; });
  $('dbtn').addEventListener('pointerdown', () => { hold = false; });
  $('dbtn').addEventListener('pointerup', los);
  $('dbtn').addEventListener('click', los, true);
  { const ds = [...list]; if (!ds.includes(datumSel)) ds.push(datumSel);
    wDatum.setItems([...ds.map(d => ({v:d, h:esc(datumLab(d))})), {v:'x', h:'Anderes Datum …'}]); wDatum.set(datumSel); }
  const lk = lokaleFuer(datumSel);
  if (!lk.some(x => x.id === dienstSel)) dienstSel = null;
  const c = dienstFuer(datumSel);
  $('dselbox').hidden = lk.length < 2;
  if (!wDienst) wDienst = makeWheel($('dsel'), v => { dienstSel = v; buildDatum(); });
  if (c && lk.length > 1) { wDienst.setItems(lk.map(x => ({v:x.id, h:dienstLabel(x, lk, true)}))); wDienst.set(c.id); }
  $('cur').textContent = c ? `Einsätze für ${fmtD(c)} ${c.f} ${c.fu} · ${c.e.length} bisher` : `Für ${fmtD({d:datumSel})} kein lokaler Dienst – erst „Dienst beginnen“.`;
}

/* ---------- Auswahl-Fenster (einheitlich wie beim Datum) ---------- */
function openSheet(title, groups, cb, tc){
  let h = title ? `<div class="sheet-t${tc ? ' hx' : ''}"${tc ? ` style="color:${tc}"` : ''}><span>${esc(title)}</span>${tc ? '<button type="button" class="xc" aria-label="Schließen">✕</button>' : ''}</div>` : '';
  groups.forEach(g => {
    if (g.label) h += `<div class="sheet-g">${esc(g.label)}</div>`;
    h += `<div class="opts" style="--c:${g.cols || 1}">` + g.items.map(it => it.e ? '<span></span>' :
      `<button type="button" data-v="${esc(it.v)}" class="${it.on ? 'on' : ''}"${it.c ? ` style="color:${it.c};--tc:${it.c}"` : ''}>${esc(it.t)}</button>`).join('') + '</div>';
  });
  $('popts').innerHTML = h;
  $('popts').className = ['Dienstfrei','Wache','Fahrzeug','Funktion','Jahr','Zeitraum'].includes(title) ? 'mid' : '';
  if (['Wache','Fahrzeug','Funktion'].includes(title)) $('popts').classList.add('big');   // fette Schrift, gewählter Eintrag mit Rahmen in Textfarbe
  $('psheet').hidden = false;
  $('psheet').querySelector('.sheet-in').scrollTop = 0;
  $('popts').querySelectorAll('button:not(.xc)').forEach(b => b.onclick = () => { $('psheet').hidden = true; cb(b.dataset.v); });
  const xc = $('popts').querySelector('.xc'); if (xc) xc.onclick = () => { $('psheet').hidden = true; };
}

$('psheet').onclick = e => { if (e.target === $('psheet')) $('psheet').hidden = true; };
$('dsheet').onclick = e => { if (e.target === $('dsheet') && Date.now() - gehalten > 900) $('dsheet').hidden = true; };

$('ddatum').onchange = () => { if ($('ddatum').value) { datumSel = $('ddatum').value; datumCustom = true; buildDatum(); } };

/* ---------- Wache / Fahrzeug / Funktion ---------- */
const pick = {w: '10', f: cfg().f || 'HLF', u: cfg().fu || 'MA'};   // Wache startet immer mit 10
const fuFor = f => f === 'RTW' ? ['RS'] : f === 'DLK' ? ['MA'] : f === 'HLF' ? FUNKTIONEN.filter(x => x !== 'RS') : FUNKTIONEN;
function fixPick(){ const ok = fuFor(pick.f); if (!ok.includes(pick.u)) pick.u = ok[0]; }   // RTW → RS, DLK → MA, HLF → nie RS
fixPick();
const ABW = ['AGZ','U','AGU','AGF','RB','BSF','RDF','K'];
const AC = {AGZ:'#a3e635', K:'#facc15', U:'#22c55e', AGU:'#2dd4bf', RB:'#3b82f6', BSF:'#a855f7', RDF:'#a855f7', AGF:'#bbf7d0'};
const abwCol = a => AC[a] || '#fff';
const abwSpan = a => `<span style="color:${abwCol(a)}">${esc(a)}</span>`;
let abw = '', schichtSel = null;   // null = Vorgabe 24
let wsch = null, wW = null, wF = null, wU = null, wA = null;
function renderPick(){
  if (!wsch) {
    wsch = makeWheel($('wsch'), v => { schichtSel = v; });
    wW = makeWheel($('bw'), v => { pick.w = v; });
    wF = makeWheel($('bf'), v => { pick.f = v; fixPick(); renderPick(); });
    wU = makeWheel($('bu'), v => { pick.u = v; });
    wA = makeWheel($('ba'), v => { abw = v; renderPick(); });
    wsch.setItems(schichtItems()); wF.setItems(fzItems()); wA.setItems(abwItems());
  }
  wW.setItems(wacheItems()); wW.set(pick.w);
  wF.set(pick.f);
  wU.setItems(fuItems(pick.f)); wU.set(pick.u);
  wA.set(abw);
  $('kombox').hidden = abw !== 'K';
  $('start').textContent = abw ? abw + ' speichern' : 'Dienst beginnen';
  $('sbox').style.display = abw ? 'none' : '';
  $('gdat').style.gridTemplateColumns = abw ? 'minmax(0,1.5fr) minmax(0,1fr)' : 'minmax(0,1.5fr) minmax(0,.6fr) minmax(0,1fr)';
  $('g3').style.display = abw ? 'none' : '';
  wsch.set(schichtSel === null ? '24' : schichtSel);
}
function wachenListe(){
  const s = new Set([1,2,3,4,10,11,20,21,30,31,40,41]);
  HIST.forEach(h => s.add(Number(h.w)));
  return [...s].filter(Boolean).sort((a,b) => a-b);
}
function wachenRaster(sel = pick.w){   // Spalten: 1/10/11 | 2/20/21 | 3/30/31 | 4/40/41
  const g = {};
  wachenListe().forEach(w => { const k = String(w)[0]; (g[k] = g[k] || []).push(String(w)); });
  const cols = Object.keys(g).sort(), rows = Math.max(...cols.map(k => g[k].length)), items = [];
  for (let r = 0; r < rows; r++) cols.forEach(k => items.push(g[k][r] ? {v:g[k][r], t:g[k][r], on:g[k][r] === String(sel)} : {e:1}));
  return {cols: cols.length, items};
}

/* ---------- Einsatz hinzufügen: Feuer | TH | Rettung | Sonstige (Top 5 oben) ---------- */
const grpOf = k => k === 'Feuer' ? 'Feuer' : k === 'Hilfeleistungen' ? 'TH' : k === 'Rettungsdienst' ? 'Rettungsdienst' : 'Sonstige';
const GC = {Feuer:KC.Feuer, TH:KC.Hilfeleistungen, Rettungsdienst:KC.Rettungsdienst, Sonstige:KC.Sonderlagen};
const EXCL = new Set(['f10','f11','f12','f13','h10','h11','h12','h13']);   // aus den Dropdowns entfernt

function stichData(){
  const all = new Map(), cnt = {};
  const addS = s => { const k = s.trim().toLowerCase(); if (k && !all.has(k)) all.set(k, s.trim()); return k; };
  Object.values(KATLIST).flat().forEach(addS);
  try { JSON.parse(localStorage.getItem('stichworte') || '[]').forEach(addS); } catch(e){}
  for (const x of alleDienste()) for (const s of x.e) { const k = addS(s); cnt[k] = (cnt[k]||0) + 1; }
  const by = {Feuer:[], TH:[], Rettungsdienst:[], Sonstige:[]};
  all.forEach((name,k) => { if (!EXCL.has(k)) by[grpOf(kat(name))].push(k); });
  const out = {};
  for (const g in by) {
    const keys = by[g], nm = k => all.get(k);
    const top = keys.filter(k => cnt[k]).sort((a,b) => cnt[b]-cnt[a] || nm(a).localeCompare(nm(b),'de')).slice(0,5);
    const rest = keys.filter(k => !top.includes(k)).sort((a,b) => nm(a).localeCompare(nm(b),'de'));
    out[g] = {top: top.map(k => [nm(k), cnt[k]]), rest: rest.map(nm)};
  }
  return out;
}

const EGRP = [['Feuer','f','Feuer'], ['TH','h','TH'], ['Rettungsdienst','r','Rettung'], ['Sonstige','s','Sonstige']];
function pickStich(g, cb){
  const d = stichData()[g], c = GC[g], groups = [], item = n => ({v:n, t:n});
  if (d.top.length) groups.push({label:'Top 5', cols:1, items: d.top.map(([n]) => item(n))});
  if (d.rest.length) groups.push({label:'Alle', cols:2, items: d.rest.map(item)});
  if (g === 'Sonstige') groups.push({cols:1, items:[{v:'__custom', t:'Anderes Stichwort …'}]});
  openSheet(g, groups, v => {
    if (v === '__custom') v = prompt('Stichwort eingeben:') || '';
    cb(v.trim());
  }, c);
}
EGRP.forEach(([g, k]) => { $('e-' + k).style.color = GC[g]; $('e-' + k).onclick = () => pickStich(g, addEinsatz); });

function addEinsatz(t){
  t = (t || '').trim();
  if (!t) return;
  const c = dienstFuer(datumSel);
  if (!c) { say(`Für ${fmtD({d:datumSel})} gibt es keinen lokalen Dienst – erst „Dienst beginnen“ (ältere Tage: in Dienste per ✎ bearbeiten).`, 'err'); return; }
  if (c.e.length >= 10) { say('Maximal 10 Einsätze pro Dienst.', 'err'); return; }
  const e = events();
  let i = e.findIndex(x => x.id === c.id) + 1;          // hinter die vorhandenen Einsätze genau dieses Dienstes
  while (i < e.length && e[i].type === 'einsatz') i++;
  e.splice(i, 0, {id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), datum:c.d, zeit:zeit(), sent:false, type:'einsatz', stichwort:t});
  saveEvents(e); renderAll();
  say(`Einsatz „${t}“ → ${fmtD(c)} gespeichert (${kat(t)}).`, 'ok');
}

/* ---------- Erfassen: Liste ---------- */
function add(ev){
  const e = events();
  e.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,5),
          datum: heute(), zeit: zeit(), sent: false, ...ev});
  saveEvents(e);
  renderAll();
}

const SEP = '&nbsp; · &nbsp;';
function renderErf(){
  const e = events();
  const offen = e.filter(x => !x.sent).length;
  $('upload').textContent = offen ? `Übertragen (${offen} offen)` : 'Übertragen (alles gesendet)';
  buildDatum();
  renderPick();
  $('liste').innerHTML = e.slice().reverse().slice(0,30).map(x => {
    const dienst = () => `FRW ${esc(x.wache)}${SEP}<span style="color:${fzCol(x.fahrzeug)}">${esc(x.fahrzeug)}</span>${SEP}<span style="color:${fuCol(x.funktion)}">${esc(x.funktion)}</span>`;
    const text = x.type === 'dienst' ? dienst()
      : x.type === 'frei' ? abwSpan(x.art) + (x.kommentar ? SEP + esc(x.kommentar) : '')
      : x.type === 'notiz' ? 'Bemerkung: ' + (x.text ? esc(x.text) : 'gelöscht')
      : x.type === 'plan' ? 'Dienstplan: ' + (x.leer ? 'Feld geleert' : 'FRW ' + esc(x.wache))
      : x.type === 'korr' ? (x.del ? 'Gelöscht: Eintrag aus der Historie' : 'Geändert: ' + (x.art ? abwSpan(x.art) : dienst()))
      : `<span style="color:${stCol(x.stichwort)}">${esc(x.stichwort)}</span>`;
    const st = x.sent ? '<span class="sent">✓</span>' : '<span class="open">offen</span>';
    return `<div class="row"><span class="rl"><span class="dt">${x.datum.slice(8,10)}.${x.datum.slice(5,7)}.${x.zeit ? ' - ' + x.zeit : ''}</span><span class="sp">${SEP}</span><span class="tx">${text}</span></span><span class="rr">${st} <button class="del" data-id="${x.id}">✕</button></span></div>`;
  }).join('') || '<div class="row">Noch nichts erfasst.</div>';
  document.querySelectorAll('#liste .del').forEach(b => b.onclick = () => delEvent(b.dataset.id));
}

function delEvent(id){
  const e = events(), i = e.findIndex(x => x.id === id);
  if (i < 0) return;
  const weg = new Set([e[i]]);
  if (e[i].type === 'dienst')
    for (let j = i+1; j < e.length && e[j].type !== 'dienst'; j++)
      if (e[j].type === 'einsatz') weg.add(e[j]);
  const n = weg.size, sent = [...weg].some(x => x.sent);
  const msg = (e[i].type === 'korr' ? (e[i].del ? 'Löschung rückgängig machen?' : 'Änderung verwerfen?') : n > 1 ? `Dienst mit ${n-1} Einsatz/Einsätzen löschen?` : 'Eintrag löschen?') +
    (sent ? '\nÜbertragene Einträge bleiben im Repo (queue/) und müssen dort extra gelöscht werden.' : '');
  if (!confirm(msg)) return;
  saveEvents(e.filter(x => !weg.has(x)));
  renderAll();
  return true;
}

/* ---------- Dienste-Liste ---------- */
let showN = 25;
const wd2 = d => new Date(dayNum(d) * 86400000).toLocaleDateString('de-DE', {weekday:'short', timeZone:'UTC'}).replace('.','');
const EDIT_AB = '2026-11-29';
function freiTage(){
  return events().filter(k => k.type === 'frei' || (k.type === 'korr' && k.art)).map(k =>
    ({d:k.datum, art:k.art, e:[], src:k.type === 'korr' ? 'x' : 'l', kom:k.kommentar || '', id:k.id, ref:k.ref, sent:k.sent}));
}

function editDienst(key){
  const x = [...alleDienste(), ...freiTage()].find(y => (y.src === 'l' ? y.id : y.ref) === key);
  if (!x) return;
  const st = {s:x.schicht || '', d:x.d, art:x.art || '', kom:x.kom || '', w:String(x.w || 10), f:x.f || 'HLF', u:x.fu || 'MA', e:[...x.e]};
  const feld = (id, label) => `<div><label>${label}</label><button type="button" class="sel" id="ed-${id}"><span></span></button></div>`;
  const rad = (id, label) => `<div><label>${label}</label><div id="ed-${id}"></div></div>`;
  $('dopts').innerHTML = `<div class="sheet-t hx"><span>Tag bearbeiten</span><button type="button" class="xc" id="ed-x" aria-label="Schließen">✕</button></div>
    <div class="g21" id="ed-grid" style="grid-template-columns:1.5fr .6fr 1fr">${rad('d', 'Datum')}<div id="ed-sbox"><label>Schicht</label><div id="ed-s"></div></div>${rad('a', 'Dienstfrei')}</div>
    <input id="ed-date" type="date" class="ghost" tabindex="-1" min="${EDIT_AB}" value="${st.d}">
    <div id="ed-kombox"><label>Kommentar</label><input id="ed-kom" class="txt" maxlength="200" value="${esc(st.kom)}"></div>
    <div id="ed-box">
      <div class="g3">${rad('w', 'Wache')}${rad('f', 'Fahrzeug')}${rad('u', 'Funktion')}</div>
      <label style="margin-top:16px">Einsätze</label>
      <div id="ed-list"></div>
      <div class="g4">${EGRP.map(([g, k, t]) => `<button type="button" class="sel" id="ed-g${k}" style="color:${GC[g]}">${t}</button>`).join('')}</div>
    </div>
    <button type="button" id="ed-ok" class="on" style="margin-top:18px;text-align:center">Speichern</button>
    <button type="button" id="ed-no" style="margin-top:8px;text-align:center">Abbrechen</button>
    <button type="button" id="ed-del" style="margin-top:22px;text-align:center;color:#ff7b7b">Eintrag löschen</button>`;
  const set = (id, text, col) => { const s = $('ed-' + id).firstElementChild; s.textContent = text; s.style.color = col || '#fff'; };
  const draw = () => {
    { const ds = datumListe().filter(d => d >= EDIT_AB); if (!ds.includes(st.d)) ds.push(st.d);
      wD.setItems([...ds.map(d => ({v:d, h:esc(datumLab(d))})), {v:'x', h:'Anderes Datum …'}]); wD.set(st.d); }
    $('ed-sbox').style.display = st.art ? 'none' : '';
    $('ed-grid').style.gridTemplateColumns = st.art ? '1.5fr 1fr' : '1.5fr .6fr 1fr';
    wW.set(st.w); wF.set(st.f); wU.setItems(fuItems(st.f)); wU.set(st.u); wA.set(st.art);
    $('ed-box').style.display = st.art ? 'none' : 'block';
    $('ed-kombox').style.display = st.art === 'K' ? 'block' : 'none';
    $('ed-list').innerHTML = st.e.map((s,i) => `<div class="eli"><span style="color:${stCol(s)}">${esc(s)}</span><button type="button" data-i="${i}" aria-label="Einsatz entfernen">✕</button></div>`).join('') || '<div class="mut">Keine Einsätze</div>';
    $('ed-list').querySelectorAll('button').forEach(b => b.onclick = () => { st.e.splice(Number(b.dataset.i), 1); draw(); });
  };
  const kal = () => { const i = $('ed-date'); i.value = st.d; try { i.showPicker(); } catch(e) { i.focus(); i.click(); } };
  const wD = makeWheel($('ed-d'), v => { if (v === 'x') { kal(); draw(); } else { st.d = v; draw(); } });   // wie in Erfassen: Rad + langer Druck = Kalender
  { let hold = false;
    const los = e => { if (hold) { hold = false; kal(); } if (e.type === 'click' && Date.now() - gehalten < 900) e.stopImmediatePropagation(); };
    halten($('ed-d'), () => { hold = true; });
    $('ed-d').addEventListener('pointerdown', () => { hold = false; });
    $('ed-d').addEventListener('pointerup', los);
    $('ed-d').addEventListener('click', los, true); }
  $('ed-date').onchange = () => { if ($('ed-date').value) { st.d = $('ed-date').value; draw(); } };
  const wS = makeWheel($('ed-s'), v => { st.s = v; });
  const wA = makeWheel($('ed-a'), v => { st.art = v; draw(); });
  const wW = makeWheel($('ed-w'), v => { st.w = v; });
  const wF = makeWheel($('ed-f'), v => { st.f = v; if (!fuFor(v).includes(st.u)) st.u = fuFor(v)[0]; draw(); });
  const wU = makeWheel($('ed-u'), v => { st.u = v; });
  wS.setItems(schichtItems()); wA.setItems(abwItems()); wW.setItems(wacheItems()); wF.setItems(fzItems());
  EGRP.forEach(([g, k]) => $('ed-g' + k).onclick = () => {
    if (st.e.length >= 10) { say('Maximal 10 Einsätze pro Dienst.', 'err'); return; }
    pickStich(g, v => { if (v) { st.e.push(v); draw(); } });
  });
  $('ed-kom').oninput = () => { st.kom = $('ed-kom').value; };
  $('ed-no').onclick = $('ed-x').onclick = () => { $('dsheet').hidden = true; };
  $('ed-del').onclick = () => {
    if (x.src === 'l') { if (!delEvent(x.id)) return; }
    else {
      if (!confirm('Diesen Eintrag löschen?')) return;
      const e = events().filter(k => !(k.type === 'korr' && k.ref === x.ref));
      e.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), zeit: zeit(), sent: false, type:'korr', ref:x.ref, datum:x.d, del:true});
      saveEvents(e);
      renderAll();
    }
    $('dsheet').hidden = true;
    say('Eintrag gelöscht.', 'ok');
  };
  $('ed-ok').onclick = () => {
    if (st.d < EDIT_AB) { say('Datum ab 29.11.26 wählen.', 'err'); return; }
    const data = st.art ? {datum:st.d, art:st.art, ...(st.art === 'K' && st.kom.trim() ? {kommentar:st.kom.trim()} : {})} : {datum:st.d, wache:Number(st.w), fahrzeug:st.f, funktion:st.u, ...(st.s === 'tag' || st.s === 'nacht' ? {schicht:st.s} : {})};
    saveEdit(x, data, st.art ? [] : st.e);
    $('dsheet').hidden = true;
    renderAll();
    say('Änderung gespeichert.', 'ok');
  };
  draw();
  $('dsheet').hidden = false;
  wS.set(st.s === 'tag' || st.s === 'nacht' ? st.s : '24');
  $('dsheet').querySelector('.sheet-in').scrollTop = 0;
}

function saveEdit(x, data, ein){
  let e = events();
  const neu = o => ({id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), zeit: zeit(), sent: false, ...o});
  if (x.src === 'x') {   // Eintrag aus der Historie: als Korrektur speichern
    e = e.filter(k => !(k.type === 'korr' && k.ref === x.ref));
    e.push(neu({type:'korr', ref:x.ref, ...data, ...(data.art ? {} : {einsaetze:ein})}));
  } else {
    const i = e.findIndex(k => k.id === x.id), old = e[i], alt = [], weg = new Set([old]);
    if (old.type === 'dienst')
      for (let j = i+1; j < e.length && e[j].type !== 'dienst'; j++)
        if (e[j].type === 'einsatz') { alt.push(e[j]); weg.add(e[j]); }
    const kopf = {id:old.id, zeit:old.zeit, sent:false, type:data.art ? 'frei' : 'dienst', ...data};
    const liste = ein.map(s => {
      const n = alt.findIndex(a => a.stichwort === s && a.datum === data.datum);
      return n >= 0 ? alt.splice(n, 1)[0] : neu({type:'einsatz', datum:data.datum, stichwort:s});
    });
    const rest = e.slice(i).filter(k => !weg.has(k));
    let p = 0;
    if (!data.art && old.type === 'frei') {   // hinter die Einsätze des vorherigen Dienstes
      p = rest.findIndex(k => k.type === 'dienst');
      if (p < 0) p = rest.length;
    }
    rest.splice(p, 0, kopf, ...liste);
    e = [...e.slice(0, i), ...rest];
  }
  saveEvents(e);
}

function renderDienste(){
  const lim = naechsterDienst();   // nächste Schicht steht oben – weiter Entferntes wird nicht gezeigt
  const real = tage().filter(g => g.d <= lim).map(g => ({d:g.d, rows:[...g.rows]}));
  freiTage().filter(f => f.d <= lim).forEach(f => { const g = real.find(r => r.d === f.d); if (g) g.rows.push(f); else real.push({d:f.d, rows:[f]}); });
  const have = new Set(real.map(g => g.d));
  const plan = [...new Set([...planTage(), lim])].filter(d => !have.has(d)).map(d => ({d, plan:true}));
  const all = [...real, ...plan].sort((a,b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0), groups = all.slice(0, showN);
  const entry = (x, i, ic) => {
    const edit = x.d >= EDIT_AB, key = edit ? ` data-key="${esc(x.src === 'l' ? x.id : x.ref)}"` : '';
    const loesch = x.src === 'l'
      ? `<span class="${x.sent ? 'sent' : 'open'}">${x.sent ? '✓' : '●'}</span>${edit ? '' : `<button class="del" data-id="${x.id}">✕</button>`}`
      : '';
    const act = `<span class="act">${loesch}</span>`;
    if (x.art) return `<div class="ent${i ? ' sep' : ''}"${key}><div class="r1"><span></span><i></i><span></span>${act}</div>${x.kom ? `<div class="r2 mut">${esc(x.kom)}</div>` : '<div class="r2 none"></div>'}</div>`;
    const ein = x.e.length
      ? `<div class="r2">${x.e.map(s => `<span style="color:${stCol(s)}">${esc(s)}</span>`).join('')}</div>`
      : '<div class="r2 none"><u></u></div>';
    return `<div class="ent${i ? ' sep' : ''}"${key}>${ic || ''}<div class="r1"><span style="color:${fzCol(x.f)}">${esc(x.f)}</span><i></i><span style="color:${fuCol(x.fu)}">${esc(x.fu)}</span>${act}</div>${ein}</div>`;
  };
  const ort = y => y.art ? abwSpan(y.art) : 'FRW ' + esc(y.w);
  $('dlist').innerHTML = groups.map(item => {
    if (item.plan) return `<div class="dz plan"><div class="dd"><span class="wd">${wd2(item.d)}</span>${fmtKurz(item.d)}</div></div>`;
    const g = item.rows, x = g[0], dd = `<span class="wd">${wd2(x.d)}</span>${fmtKurz(x.d)}`;
    const same = g.every(y => !y.art && y.w === x.w);
    const dienste = g.filter(y => !y.art), split = dienste.length === 2;   // geteilter Dienst: Nacht oben (aktuellster), Tag unten
    const rows = split ? schichtOrdnung(g) : g;
    const ico = y => { if (y.art) return ''; const i = schichtIcon(schichtVon(y, g)); return split ? i : i.replace('class="ic', 'class="ic solo'); };   // einzelner Dienst: Icon auf Höhe der ersten Zeile, damit es „FRW 10“ nicht überdeckt
    const body = same
      ? `<div class="dw" style="grid-row:1 / span ${g.length}">${ort(x)}</div>` + rows.map((y,i) => entry(y,i,ico(y))).join('')
      : rows.map((y,i) => `<div class="dw">${ort(y)}</div>` + entry(y,i,ico(y))).join('');
    return `<div class="dz"><div class="dd">${dd}</div><div class="dc">${body}</div></div>`;
  }).join('');
  $('mehr').style.display = all.length > showN ? 'block' : 'none';
  document.querySelectorAll('#dlist .del').forEach(b => b.onclick = () => delEvent(b.dataset.id));
  document.querySelectorAll('#dlist .ent[data-key]').forEach(el => halten(el, () => editDienst(el.dataset.key)));   // Bearbeiten durch langes Drücken
}

$('mehr').onclick = () => { showN += 50; renderDienste(); };
$('status').onclick = () => { $('status').textContent = ''; };

/* ---------- Dienstplan: Jahresübersicht (Excel „Dienstpläne“ + Einträge aus der App) ---------- */
let PLAN = {};
const KM_WACHE = {1:150, 2:147, 3:140, 4:148, 10:144, 11:168, 20:148, 21:158, 30:139, 31:130, 40:164, 41:153};
const PKURZ = {'Onl.F':'OnF', 'Sonst.FB':'SFB', 'B-III':'B3', 'B-III V':'B3V', 'B-II':'B2', 'BII-P':'B2P'};
const planCol = c => /^\d+$/.test(c) ? '#dc2626' : c === 'UD' ? '#15803d' : c === 'AGS' ? AC.AGZ : (c === 'B-III' || c === 'B-III V') ? '#f97316' : (c === 'K' || c === 'KX') ? '#facc15'
  : AC[c] ? AC[c] : (c === 'AMed' || c === 'GAmt') ? '#38bdf8' : (c === 'Onl.F' || c === 'Sonst.FB') ? '#f59e0b' : '#9ca3af';
function planDaten(){   // Excel als Grundlage; was in der App erfasst oder geändert wurde, hat Vorrang
  const m = {...PLAN}, app = {};
  const korr = events().filter(k => k.type === 'korr');
  korr.forEach(k => { delete m[k.ref.split('|')[0]]; });
  events().filter(k => k.type === 'plan').forEach(k => { if (k.leer) delete m[k.datum]; else m[k.datum] = String(k.wache); });
  const set = (d, c) => { const l = app[d] = app[d] || []; if (!l.includes(c)) l.push(c); };
  const geaendert = new Set(korr.map(k => k.ref));
  alleDienste().filter(x => x.src === 'l' || geaendert.has(x.ref)).forEach(x => set(x.d, String(x.w)));
  freiTage().forEach(f => set(f.d, f.art));
  for (const d in app) m[d] = app[d].join('/');
  events().filter(k => k.type === 'plan').forEach(k => { if (k.leer) delete m[k.datum]; else m[k.datum] = String(k.wache); });   // eigene Plan-Eingabe gilt auch an erfassten Tagen
  return m;
}
const WEISS_TAGE = new Set(Object.entries({2021:'0523 0603 0710 0924 1017 1028 1110',2022:'0120 0124 0303 0307 0401 0403 0430 0521 0526 0530 0620 0717 0720 0723 0726 0728 0813 0831 0924 1007 1009 1018 1114 1209 1230',2023:'0104 0112 0125 0218 0501 0507 0518 0526 0531 0608 0621 0707 0709 0712 0718 0720 0808 0904 0929 1007 1022 1102 1115 1209 1224 1227 1230',2024:'0102 0120 0129 0315 0320 0328 0410 0528 0624 0709 0711 0715 0721 0822 0826 0830 0901 0907 0910 0912 0928 1011 1013 1016 1022 1118 1213 1226 1230',2025:'0105 0116 0222 0414 0719 0908 1003 1026 1106 1119 1213',2026:'0106 0227 0402 0509 0602 0629 0816 0827 0909 1003 1027 1102 1218',2027:'0110 0121 0203 0227 0419 0514 0606 0617 0630 0817 0913 1031 1124 1218'}).flatMap(([y, s]) => s.split(' ').map(t => y + '-' + t.slice(0,2) + '-' + t.slice(2))));   // Tage mit weiß-roter Schraffur in der Excel-Dienstplanübersicht (nicht grün-rot = AGZ)
let planJahr = heute().slice(0,4);
const planJahre = m => [...new Set([heute().slice(0,4), ...Object.keys(m).map(d => d.slice(0,4))])].sort().reverse();
function renderPlan(){
  const m = planDaten(), y = planJahr, cnt = {};
  $('plab').textContent = y;
  const js = planJahre(m).slice().reverse(), ji = js.indexOf(y);
  $('pzur').disabled = ji <= 0; $('pvor').disabled = ji >= js.length - 1;
  let h = '<b></b>' + MON.map(x => `<b>${x}</b>`).join('');
  for (let d = 1; d <= 31; d++) {
    h += `<b>${d}</b>`;
    for (let mo = 0; mo < 12; mo++) {
      if (d > new Date(Date.UTC(+y, mo+1, 0)).getUTCDate()) { h += '<i class="no"></i>'; continue; }
      const key = `${y}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`, c = m[key], wi = wdIdx(key);
      const cls = (key === heute() ? ' now' : '') + (WEISS_TAGE.has(key) ? ' wr' : '');
      if (c) {
        c.split('/').forEach(p => cnt[p] = (cnt[p]||0) + 1);
        const col = planCol(c.split('/')[0]);
        h += `<i class="c${cls}" data-d="${key}" style="background:${col};color:${txtOn(col)}">${esc(PKURZ[c] || c)}</i>`;
      } else h += `<i class="${wi > 4 ? 'we' : ''}${cls}" data-d="${key}">${WTN[wi]}</i>`;
    }
  }
  $('pgrid').innerHTML = `<div class="pg">${h}</div>`;
  $('pgrid').querySelectorAll('i[data-d]').forEach(i => { halten(i, () => planDialog(i.dataset.d)); i.onclick = () => { if (Date.now() - gehalten > 900) tagInfo(i.dataset.d); }; });
  const zeile = (name, col, anz, km) => `<div class="km"><span><i style="background:${col}"></i>${name}</span><b>${anz}×</b><em>${km.toLocaleString('de-DE')} km</em></div>`;
  const fahrten = [
    ...Object.keys(cnt).filter(c => /^\d+$/.test(c)).sort((a,b) => a-b).map(w => ['Wache ' + w, '#dc2626', cnt[w], cnt[w] * (KM_WACHE[w]||0)]),
    ...[['RettungsDienst Fortb.', 'RDF', 136], ['BrandSchutz Fortb.', 'BSF', 136], ['Sonstige Fortb.', 'Sonst.FB', 136], ['ArbeitsMedizin', 'AMed', 124], ['GesundheitsAmt', 'GAmt', 136]]
      .filter(f => cnt[f[1]]).map(f => [f[0], planCol(f[1]), cnt[f[1]], cnt[f[1]] * f[2]])
  ];
  const sa = fahrten.reduce((a,f) => a + f[2], 0), sk = fahrten.reduce((a,f) => a + f[3], 0);
  $('pkm').innerHTML = fahrten.length
    ? fahrten.map(f => zeile(...f)).join('') + `<div class="km sum"><span>Fahrten nach FFM</span><b>${sa}×</b><em>${sk.toLocaleString('de-DE')} km</em></div>`
    : '<div class="mut">Keine Daten</div>';
  const folge = ['U','UD','AGS','AGZ','AGU','AGF','RB','BSF','RDF','Sonst.FB','AMed','GAmt','K','KX'];
  const rang = c => /^\d+$/.test(c) ? Number(c) - 1000 : folge.includes(c) ? folge.indexOf(c) : 99;
  $('panz').innerHTML = Object.keys(cnt).sort((a,b) => rang(a) - rang(b) || a.localeCompare(b)).map(c =>
    { const col = /^\d+$/.test(c) ? '#f87171' : c === 'U' ? '#4ade80' : c === 'UD' ? planCol('U') : planCol(c);
      return `<div class="tile" style="color:${col}"><b>${cnt[c]}</b><span>${/^\d+$/.test(c) ? 'FRW ' + c : esc(c === 'U' ? 'UdZ' : (PKURZ[c] || c))}</span></div>`; }).join('') || '<div class="mut">Keine Daten</div>';
}

/* Tag kurz halten → eintragen (kurzes Antippen macht nichts) */
let gehalten = 0;
function halten(el, cb){
  let t = null, x = 0, y = 0;
  const stop = () => { clearTimeout(t); t = null; };
  el.onpointerdown = e => { x = e.clientX; y = e.clientY; stop(); t = setTimeout(() => { gehalten = Date.now(); if (navigator.vibrate) navigator.vibrate(25); cb(); }, 450); };
  el.onpointermove = e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); };
  el.onpointerup = el.onpointercancel = el.onpointerleave = stop;
  el.oncontextmenu = e => e.preventDefault();
}
const notizen = () => { const m = {}; events().filter(k => k.type === 'notiz').forEach(k => { if (k.text) m[k.datum] = k.text; else delete m[k.datum]; }); return m; };   // freie Bemerkung je Tag, neuester Eintrag gilt
function tagInfo(d){
  const ds = alleDienste().filter(x => x.d === d), fr = freiTage().filter(x => x.d === d);
  const dienst = x => { const t = schichtVon(x, ds); return `<div style="margin:12px 4px 0;text-align:center"><div style="font-weight:700">${t ? (t === 'tag' ? 'Tag' : 'Nacht') + SEP : ''}FRW ${esc(x.w)}${SEP}<span style="color:${fzCol(x.f)}">${esc(x.f)}</span>${SEP}<span style="color:${fuCol(x.fu)}">${esc(x.fu)}</span></div>`
    + `<div style="margin-top:4px">${x.e.length ? x.e.map(t => `<span style="color:${stCol(t)};margin-right:10px;white-space:nowrap">${esc(t)}</span>`).join('') : '<span class="mut">Keine Einsätze</span>'}</div></div>`; };
  const frei = x => `<div style="margin:12px 4px 0;font-weight:700;text-align:center">${abwSpan(x.art)}${x.kom ? SEP + esc(x.kom) : ''}</div>`;
  const plan = planDaten()[d];
  const pk = (events().filter(k => k.type === 'plan' && k.datum === d).pop() || {}).kommentar || '';
  const leer = !ds.length && !fr.length, nt = notizen()[d] || '';
  $('dopts').innerHTML = `<div class="sheet-t hx"><span>${wdLabel(d)}</span><button type="button" class="xc" id="ti-x" aria-label="Schließen">✕</button></div>`
    + schichtOrdnung(ds).map(dienst).join('') + fr.map(frei).join('')
    + (nt || pk ? `<div style="margin:12px 4px 0;white-space:pre-wrap;text-align:center">${esc(nt || pk)}</div>` : '')
    + (leer && (plan || !(nt || pk)) ? `<div class="mut" style="margin:12px 4px 0;text-align:center">${plan ? 'Plan: ' + esc(/^\d/.test(plan) ? 'FRW ' + plan : plan) : 'Kein Eintrag'}</div>` : '')
    + `<button type="button" id="ti-ok" style="margin-top:18px;text-align:center">Schließen</button>`;
  $('dsheet').hidden = false;
  $('dsheet').querySelector('.sheet-in').scrollTop = 0;
  $('ti-ok').onclick = $('ti-x').onclick = () => { $('dsheet').hidden = true; };
}
function planDialog(d){
  const evs = events(), akt = planDaten()[d] || '';
  const erfasst = alleDienste().some(x => x.d === d && (x.src === 'l' || evs.some(k => k.type === 'korr' && k.ref === x.ref))) || evs.some(k => k.type === 'korr' && k.art && k.datum === d);
  const frei = evs.filter(k => k.type === 'frei' && k.datum === d).pop();
  const st = {w: /^\d+$/.test(akt) ? akt : '', art: ABW.includes(akt) ? akt : '', kom: notizen()[d] || (evs.filter(k => (k.type === 'frei' || k.type === 'plan') && k.datum === d && !k.leer).pop() || {}).kommentar || ''};
  const kom0 = st.kom;
  const knopf = (id, t, extra) => `<button type="button" id="pd-${id}" style="margin-top:8px;text-align:center${extra || ''}">${t}</button>`;
  $('dopts').innerHTML = `<div class="sheet-t">${wdLabel(d)}</div>
    <div class="mut" style="margin:0 4px">Aktuell: ${akt ? esc(/^\d/.test(akt) ? 'FRW ' + akt : akt) : 'kein Eintrag'}</div>` + (erfasst ? `<div class="mut" style="margin:10px 4px 0">Für diesen Tag ist schon ein Dienst erfasst. Hier änderst du die Anzeige im Dienstplan, den Dienst selbst unter „Dienste“.</div>` : '') + `<div class="g21" style="grid-template-columns:1fr 1fr">
      <div><label>Wache</label><div id="pd-w"></div></div>
      <div><label>Dienstfrei</label><div id="pd-a"></div></div>
    </div>
    <div id="pd-kombox"><label>Bemerkung</label><textarea id="pd-kom" class="txt" rows="2" maxlength="500" style="width:100%;resize:none">${esc(st.kom)}</textarea></div>
    <button type="button" id="pd-ok" class="on" style="margin-top:18px;text-align:center">Speichern</button>
    ${knopf('no', 'Abbrechen')}${knopf('leer', 'Feld leeren', ';margin-top:22px;color:#ff7b7b')}${knopf('reset', 'Eigene Eingabe zurücksetzen')}`;
  const zu = () => { $('dsheet').hidden = true; };
  $('dsheet').hidden = false;
  $('dsheet').querySelector('.sheet-in').scrollTop = 0;
  $('pd-no').onclick = zu;
  const wW = makeWheel($('pd-w'), v => { st.w = v; if (v) st.art = ''; draw(); });
  const wA = makeWheel($('pd-a'), v => { st.art = v; if (v) st.w = ''; draw(); });
  wW.setItems([{v:'', h:'–'}, ...wacheItems()]); wA.setItems(abwItems());
  const draw = () => {
    wW.set(st.w); wA.set(st.art);
  };
  const schreibe = neu => {   // ersetzt frühere eigene Eingaben dieses Tages
    const e = events().filter(k => !((k.type === 'frei' || k.type === 'plan') && k.datum === d));
    if (neu) e.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), zeit: zeit(), sent: false, datum: d, ...neu});
    saveEvents(e); zu(); renderAll();
  };
  $('pd-kom').oninput = () => { st.kom = $('pd-kom').value; };
  $('pd-ok').onclick = () => {
    const kom = st.kom.trim();
    if (kom !== kom0.trim()) {   // Bemerkung gilt für den Tag, auch ohne Wache/Dienstfrei
      const e = events().filter(k => !(k.type === 'notiz' && k.datum === d));
      e.push({id: Date.now().toString(36) + Math.random().toString(36).slice(2,5), zeit: zeit(), sent: false, type: 'notiz', datum: d, text: kom});
      saveEvents(e);
    }
    if (!st.w && !st.art) { if (kom !== kom0.trim()) { zu(); renderAll(); } else say('Wache oder Dienstfrei wählen.', 'err'); return; }
    schreibe(st.art ? {type:'frei', art:st.art, ...(kom ? {kommentar:kom} : {})} : {type:'plan', wache:Number(st.w), ...(kom ? {kommentar:kom} : {})});
  };
  $('pd-leer').onclick = () => schreibe({type:'plan', leer:true});
  $('pd-reset').onclick = () => schreibe(null);
  draw();
}
const blaettern = r => { const js = planJahre(planDaten()).slice().reverse(), j = js[js.indexOf(planJahr) + r]; if (j) { planJahr = j; renderPlan(); } };
$('pzur').onclick = () => blaettern(-1);
$('pvor').onclick = () => blaettern(1);
$('pbtn').onclick = () => openSheet('Jahr', [{cols:3, items: planJahre(planDaten()).map(j => ({v:j, t:j, on:j === planJahr}))}],
  v => { planJahr = v; renderPlan(); });

function renderAll(){ renderDash(); renderStat(); renderErf(); renderDienste(); renderPlan(); }

/* ---------- GitHub ---------- */
function hdr(){
  return {'Authorization':'Bearer ' + cfg().token, 'Accept':'application/vnd.github+json', 'Content-Type':'application/json'};
}
const api = p => `https://api.github.com/repos/${cfg().repo}/contents/${p}`;
const needCfg = () => cfg().repo && cfg().token;

let _gh = Promise.resolve();   // alle Schreibzugriffe nacheinander (sonst 409 bei parallelen Commits)
const ghPut = (path, mk) => _gh = _gh.catch(() => {}).then(async () => {
  let last;
  for (let v = 0; v < 5; v++) {
    const r = await fetch(api(path), {method:'PUT', headers:hdr(), body: JSON.stringify(await mk())});
    if (r.ok) return;
    last = r.status + ': ' + (await r.text()).slice(0,200);
    if (r.status !== 409 && r.status !== 422) break;
    await new Promise(z => setTimeout(z, 600 * (v + 1)));
  }
  throw new Error(last);
});

async function putEvent(ev){
  const {id, sent, zeit: z, ...payload} = ev;
  const name = new Date().toISOString().replace(/[-:.]/g,'') + '-' + Math.random().toString(36).slice(2,6) + '.json';
  await ghPut('queue/' + name, () => ({message: ev.type, content: utf8b64(JSON.stringify(payload))}));
}

async function putFile(path, text, msg){
  await ghPut(path, async () => {
    let sha;
    const g = await fetch(api(path) + '?t=' + Date.now(), {headers:hdr(), cache:'no-store'});
    if (g.ok) sha = (await g.json()).sha;
    return {message:msg, content:utf8b64(text), ...(sha ? {sha} : {})};
  });
}

const sichereDaten = () => putFile('backup/daten.json',
  JSON.stringify({gesichert:new Date().toISOString(), events:events()}), 'Daten gesichert')
  .then(() => { saveCfg({lsD:new Date().toISOString()}); zeigeStand(); });

const stamp = iso => {
  if (!iso) return 'noch nie';
  const d = new Date(iso);
  return d.toLocaleDateString('de-DE', {day:'2-digit', month:'2-digit', year:'2-digit'}) + ' ' + d.toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'});
};
function zeigeStand(){
  const c = cfg();
  $('lastsave').innerHTML = `Letzte Sicherung<br>Daten: <b style="color:#fff">${stamp(c.lsD)}</b>`;
}
async function ladeStand(){   // tatsächlicher Stand aus dem Repo (letzter Commit je Datei)
  if (!needCfg()) return;
  for (const [path, key] of [['backup/daten.json','lsD']]) {
    try {
      const r = await fetch(`https://api.github.com/repos/${cfg().repo}/commits?path=${path}&per_page=1`, {headers:hdr()});
      if (r.ok) { const j = await r.json(); if (j[0]) saveCfg({[key]: j[0].commit.committer.date}); }
    } catch(e){}
  }
  zeigeStand();
}

async function ladeStichworte(){
  if (!needCfg()) return;
  try {
    const r = await fetch(api('stichworte.json'), {headers:{...hdr(), 'Accept':'application/vnd.github.raw+json'}});
    if (r.ok) localStorage.setItem('stichworte', await r.text());
  } catch(e){}
}

let uploading = false;
async function doUpload(auto){
  if (uploading) return;
  if (!needCfg()) { if (!auto) say('Repo/Token fehlen (Tab Sicherung).', 'err'); return; }
  const e = events(), offen = e.filter(x => !x.sent);
  if (!offen.length) { if (!auto) say('Nichts zu übertragen.', 'ok'); return; }
  uploading = true;
  say(auto ? 'Automatische Übertragung …' : 'Übertrage …');
  let n = 0;
  try {
    for (const ev of offen) { await putEvent(ev); ev.sent = true; n++; saveEvents(e); }
    say(`${n} Eintrag/Einträge übertragen${auto ? ' (automatisch)' : ''}.`, 'ok');
    sichereDaten().catch(() => {});
  } catch (err) {
    say(`${n} übertragen, dann Fehler:\n${err.message}`, 'err');
  }
  uploading = false;
  renderAll();
  ladeStichworte();
}

$('upload').onclick = () => doUpload(false);

$('sichern').onclick = async () => {
  if (!needCfg()) { say('Repo/Token fehlen.', 'err'); return; }
  say('Sichere …');
  try { await sichereDaten(); say('Daten im Repo gesichert.', 'ok'); }
  catch (err) { say('Fehler: ' + err.message, 'err'); }
};

$('restore').onclick = async () => {
  if (!needCfg()) { say('Repo/Token fehlen.', 'err'); return; }
  try {
    const r = await fetch(api('backup/daten.json'), {headers:{...hdr(), 'Accept':'application/vnd.github.raw+json'}});
    if (!r.ok) { say('Keine Sicherung gefunden (' + r.status + ').', 'err'); return; }
    const j = await r.json();
    if (!confirm(`Sicherung vom ${j.gesichert.slice(0,16).replace('T',' ')} mit ${j.events.length} Einträgen laden?\nLokale Einträge werden ersetzt.`)) return;
    saveEvents(j.events);
    renderAll();
    say('Wiederhergestellt.', 'ok');
  } catch (err) { say('Fehler: ' + err.message, 'err'); }
};

/* ---------- Eingaben ---------- */
$('start').onclick = () => {
  const wache = Number(pick.w), datum = datumSel;
  if (!datum) { say('Datum wählen.', 'err'); return; }
  if (abw) {
    if (alleDienste().some(x => x.d === datum) && !confirm('Für dieses Datum gibt es schon einen Dienst. Trotzdem speichern?')) return;
    const art = abw;
    abw = ''; datumSel = null; datumCustom = false; dienstSel = null;
    const kom = art === 'K' ? $('kom').value.trim() : '';
    $('kom').value = '';
    add({type:'frei', datum, art, ...(kom ? {kommentar:kom} : {})});
    say(art + ' lokal gespeichert.', 'ok');
    return;
  }
  if (!wache) { say('Wache fehlt.', 'err'); return; }
  if (alleDienste().some(x => x.d === datum && !x.u) && !confirm('Für dieses Datum gibt es schon einen Dienst. Als zweite Hälfte (anderes Fahrzeug) anlegen?')) return;
  saveCfg({w:wache, f:pick.f, fu:pick.u});
  const sch = schichtSel === null ? '24' : schichtSel;
  datumSel = null; datumCustom = false; dienstSel = null; schichtSel = null;
  add({type:'dienst', datum, wache, fahrzeug:pick.f, funktion:pick.u, ...(sch === 'tag' || sch === 'nacht' ? {schicht:sch} : {})});
  say('Dienst lokal gespeichert.', 'ok');
};

$('save').onclick = () => {
  const t = $('token').value.trim();
  saveCfg({repo:$('repo').value.trim(), auto:$('auto').checked, ...(t ? {token:t} : {})});
  $('token').value = '';
  if (t) $('token').placeholder = '(gespeichert)';
  say('Einstellungen gespeichert.', 'ok');
  ladeStichworte();
  ladeStamm();
};

// Reihenfolge von alt nach neu, „Alle Jahre“ (leer) am neuen Ende
const dashJahre = () => [...[...new Set(tage().map(t => t.d.slice(0,4)))].sort(), ''];
const dashBlaettern = r => { const l = dashJahre(), i = l.indexOf(jahrSel) + r; if (l[i] !== undefined) { jahrSel = l[i]; renderDash(); renderStat(); } };
$('jzur').onclick = () => dashBlaettern(-1);
$('jvor').onclick = () => dashBlaettern(1);
$('jbtn').onclick = () => {
  const jahre = [...new Set(tage().map(t => t.d.slice(0,4)))].sort().reverse();
  openSheet('Zeitraum', [{cols:1, items:[{v:'', t:'Alle Jahre', on:!jahrSel}]}, {cols:3, items: jahre.map(j => ({v:j, t:j, on:j === jahrSel}))}],
    v => { jahrSel = v; renderDash(); renderStat(); });
};
document.querySelectorAll('#jv-seg button').forEach(b => b.onclick = () => { jvState.mode = b.dataset.m; renderStat(); });

/* ---------- Tabs ---------- */
const TABS = ['t-dash','t-erf','t-dienste','t-plan','t-set'];
const curTab = () => TABS.find(id => $(id).classList.contains('on'));
function tab(id, dir){
  document.querySelectorAll('section').forEach(s => { s.classList.toggle('on', s.id === id); s.classList.remove('fr','fl'); });
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  if (dir) { const s = $(id); void s.offsetWidth; s.classList.add(dir > 0 ? 'fr' : 'fl'); }
  localStorage.setItem('tab', id);
  window.scrollTo(0, 0);
  if (id === 't-set') { zeigeStand(); ladeStand(); }
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  const d = TABS.indexOf(b.dataset.tab) - TABS.indexOf(curTab());
  tab(b.dataset.tab, d ? Math.sign(d) : 0);
});

/* Dashboard: Jahres-Bubble löst sich beim Scrollen ab und bleibt oben mittig stehen */
addEventListener('scroll', () => { const j = document.querySelector('#t-dash .jahr'); if (j) j.classList.toggle('fix', scrollY > 0 && j.getBoundingClientRect().top <= 12); }, {passive:true});

/* Wischen zwischen den Seiten */
let sx = 0, sy = 0, st = 0, sok = false;
document.addEventListener('touchstart', e => {
  const t = e.touches[0];
  sx = t.clientX; sy = t.clientY; st = Date.now();
  sok = e.touches.length === 1 && $('dsheet').hidden && $('psheet').hidden && sx > 24 && sx < window.innerWidth - 24;   // Ränder gehören der Android-Zurück-Geste
}, {passive:true});
document.addEventListener('touchend', e => {
  if (!sok) return;
  sok = false;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - st > 700) return;
  if (curTab() === 't-plan') { (dx < 0 ? $('pvor') : $('pzur')).click(); return; }   // Dienstplan: Wischen wechselt das Jahr
  if (curTab() === 't-dash') { (dx < 0 ? $('jvor') : $('jzur')).click(); return; }   // Dashboard: Wischen wechselt das Jahr (wie in der FF-App)
  const i = TABS.indexOf(curTab()) + (dx < 0 ? 1 : -1);
  if (i >= 0 && i < TABS.length) tab(TABS[i], dx < 0 ? 1 : -1);
}, {passive:true});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    fsArmed = !fsManuell;
    buildDatum();
    renderPick();
    if (cfg().auto !== false) doUpload(true);
  }
});

/* ---------- Vollbild (Fullscreen-API, braucht eine Berührung) ---------- */
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement
  || (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches ? document.documentElement : null);
function vollbild(an){
  const d = document.documentElement;
  try {
    if (an) { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) { const r = f.call(d, {navigationUI:'hide'}); if (r && r.catch) r.catch(() => {}); } }
    else { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x) { const r = x.call(document); if (r && r.catch) r.catch(() => {}); } }
  } catch(e){}
}
let fsArmed = true;   // je Start bzw. Rückkehr in die App einmal beim ersten Antippen
let fsManuell = false; // nach manuellem Beenden kein automatisches Vollbild mehr bis zum nächsten Start
const fsTap = e => {
  if (e && e.target && e.target.closest && e.target.closest('#fsbtn')) return;
  if (fsArmed && !fsManuell && cfg().vollbild !== false && !fsEl()) { fsArmed = false; vollbild(true); }
};
['click','touchend'].forEach(ev => document.addEventListener(ev, fsTap, {passive:true, capture:true}));
$('fsbtn').onclick = () => {
  fsArmed = false;
  if (fsEl()) { fsManuell = true; vollbild(false); }
  else { fsManuell = false; vollbild(true); }
};
$('fsauto').onchange = () => saveCfg({vollbild:$('fsauto').checked});

/* ---------- Stammdaten (Historie + Dienstplan) aus dem privaten Daten-Repo ---------- */
function applyStamm(o){
  HIST = o.hist || []; PLAN = o.plan || {};
  $('ver').textContent = 'Version ' + VERSION + ' · ' + HIST.length + ' Dienste in der Historie';
}
async function holeStamm(){
  let r;
  try { r = await fetch(api('stammdaten.json') + '?t=' + Date.now(), {headers:{...hdr(), 'Accept':'application/vnd.github.raw+json'}, cache:'no-store'}); }
  catch (e) { throw new Error('Keine Verbindung zu GitHub.'); }
  if (!r.ok) throw new Error({401:'Token ungültig oder abgelaufen.', 403:'Zugriff verweigert (Token-Berechtigung prüfen).', 404:'stammdaten.json nicht gefunden (Repository oder Token falsch?).'}[r.status] || 'Fehler ' + r.status);
  const t = await r.text();
  return {t, o: JSON.parse(t)};
}
async function pruefeRepoPrivat(){
  let r;
  try { r = await fetch(`https://api.github.com/repos/${cfg().repo}`, {headers:hdr(), cache:'no-store'}); }
  catch (e) { throw new Error('Keine Verbindung zu GitHub.'); }
  if (!r.ok) throw new Error({401:'Token ungültig oder abgelaufen.', 403:'Zugriff verweigert (Token-Berechtigung prüfen).', 404:'Repository nicht gefunden (Name oder Token-Zugriff prüfen).'}[r.status] || 'Fehler ' + r.status);
  if (!(await r.json()).private) throw new Error('Das Repository ist öffentlich – aus Datenschutzgründen abgebrochen. Bitte ein privates Repository verwenden.');
}
async function ladeStamm(){   // im Hintergrund: neue Version der Stammdaten übernehmen
  if (!needCfg()) return;
  try {
    const {t, o} = await holeStamm();
    if (t !== localStorage.getItem('stamm')) { localStorage.setItem('stamm', t); applyStamm(o); renderAll(); }
  } catch (e) {}
}
function zeigeSetup(){
  $('setup').hidden = false;
  $('su-repo').value = cfg().repo || DEFAULT_REPO;
  $('su-go').onclick = async () => {
    const repo = $('su-repo').value.trim(), tok = $('su-token').value.trim(), msg = $('su-msg');
    if (!/^[^\/\s]+\/[^\/\s]+$/.test(repo) || !tok) { msg.textContent = 'Bitte Repository (Besitzer/Name) und Token eingeben.'; return; }
    msg.textContent = ''; $('su-go').disabled = true; $('su-go').textContent = 'Verbinde …';
    const alt = cfg(); saveCfg({repo, token:tok});
    try {
      await pruefeRepoPrivat();
      const {t, o} = await holeStamm();
      localStorage.setItem('stamm', t); applyStamm(o);
      $('setup').hidden = true; $('su-token').value = '';
      start();
    } catch (e) {
      saveCfg({repo:alt.repo, token:alt.token});
      msg.textContent = e.message;
    }
    $('su-go').disabled = false; $('su-go').textContent = 'Verbinden';
  };
}

/* ---------- Start ---------- */
function start(){
  const c = cfg();
  $('repo').value = c.repo || DEFAULT_REPO;
  $('auto').checked = c.auto !== false;
  $('fsauto').checked = c.vollbild !== false;
  if (c.token) $('token').placeholder = '(gespeichert)';
  zeigeStand();
  $('ver').textContent = 'Version ' + VERSION + ' · ' + HIST.length + ' Dienste in der Historie';
  renderAll();
  ladeStichworte();
  tab('t-erf');
  if (c.auto !== false) doUpload(true);
  ladeStamm();
}
(function boot(){
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  try { const st = localStorage.getItem('stamm'); if (st) applyStamm(JSON.parse(st)); } catch (e) {}
  if (!HIST.length || !needCfg()) { zeigeSetup(); return; }
  start();
})();
