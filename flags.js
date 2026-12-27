/* © 2026 Cove (@covesms). Все права защищены: код и дизайн студии нельзя копировать без разрешения автора. All rights reserved, see LICENSE. */
/* Флаги стран, нарисованные простыми фигурами (эмодзи-флаги не везде отображаются). */
(function () {
  // h: горизонтальные полосы, v: вертикальные; [цвет, вес]
  // x: дополнительные фигуры: ['c',cx,cy,r,цвет] круг, ['s',cx,cy,r,цвет] звезда,
  // ['r',x,y,w,h,цвет] прямоугольник, ['t',цвет,ширина] треугольник у древка,
  // ['d',цвет] ромб, ['n',цвет,толщина,cx] скандинавский крест, ['+',цвет,толщина] прямой крест,
  // ['x',цвет,толщина] диагональный крест
  const F = [
    ['RU', 'Россия', { h: ['#fff', '#0039a6', '#d52b1e'] }],
    ['KZ', 'Казахстан', { h: ['#00afca'], x: [['c', .5, .46, .17, '#fec50c'], ['r', .06, 0, .05, 1, '#fec50c']] }],
    ['UZ', 'Узбекистан', { h: [['#0099b5', 5], ['#ce1126', .4], ['#fff', 5], ['#ce1126', .4], ['#1eb53a', 5]], x: [['c', .16, .17, .1, '#fff'], ['c', .19, .17, .09, '#0099b5']] }],
    ['KG', 'Киргизия', { h: ['#e8112d'], x: [['c', .5, .5, .25, '#ffef00'], ['c', .5, .5, .14, '#e8112d'], ['c', .5, .5, .1, '#ffef00']] }],
    ['TJ', 'Таджикистан', { h: [['#cc0000', 2], ['#fff', 3], ['#006600', 2]], x: [['c', .5, .5, .07, '#f8c300']] }],
    ['AM', 'Армения', { h: ['#d90012', '#0033a0', '#f2a800'] }],
    ['AZ', 'Азербайджан', { h: ['#0092bc', '#e4002b', '#00af66'], x: [['c', .48, .5, .13, '#fff'], ['c', .51, .5, .105, '#e4002b'], ['s', .6, .5, .06, '#fff']] }],
    ['GE', 'Грузия', { h: ['#fff'], x: [['+', '#ff0000', .18], ['r', 0.1583, 0.185, .0934, .04, '#ff0000'], ['r', 0.1917, 0.135, .0267, .14, '#ff0000'], ['r', 0.1583, 0.775, .0934, .04, '#ff0000'], ['r', 0.1917, 0.725, .0267, .14, '#ff0000'], ['r', 0.7483, 0.185, .0934, .04, '#ff0000'], ['r', 0.7817, 0.135, .0267, .14, '#ff0000'], ['r', 0.7483, 0.775, .0934, .04, '#ff0000'], ['r', 0.7817, 0.725, .0267, .14, '#ff0000']] }],
    ['BY', 'Беларусь', { h: [['#c8313e', 2], ['#4aa657', 1]], x: [['r', 0, 0, .11, 1, '#fff'], ['r', .03, 0, .05, 1, '#c8313e']] }],
    ['UA', 'Украина', { h: ['#0057b7', '#ffd700'] }],
    ['MD', 'Молдова', { v: ['#0046ae', '#ffd200', '#cc092f'] }],
    ['US', 'США', { h: ['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'], x: [['r', 0, 0, .42, .54, '#3c3b6e']] }],
    ['GB', 'Великобритания', { h: ['#012169'], x: [['x', '#fff', .2], ['x', '#c8102e', .07], ['+', '#fff', .3], ['+', '#c8102e', .18]] }],
    ['DE', 'Германия', { h: ['#000', '#dd0000', '#ffce00'] }],
    ['FR', 'Франция', { v: ['#0055a4', '#fff', '#ef4135'] }],
    ['IT', 'Италия', { v: ['#009246', '#fff', '#ce2b37'] }],
    ['ES', 'Испания', { h: [['#aa151b', 1], ['#f1bf00', 2], ['#aa151b', 1]] }],
    ['PL', 'Польша', { h: ['#fff', '#dc143c'] }],
    ['NL', 'Нидерланды', { h: ['#ae1c28', '#fff', '#21468b'] }],
    ['PT', 'Португалия', { v: [['#006600', 2], ['#ff0000', 3]], x: [['c', .4, .5, .16, '#ffcc00'], ['c', .4, .5, .11, '#ff0000']] }],
    ['SE', 'Швеция', { h: ['#006aa7'], x: [['n', '#fecc00', .2, .36]] }],
    ['FI', 'Финляндия', { h: ['#fff'], x: [['n', '#002f6c', .22, .36]] }],
    ['NO', 'Норвегия', { h: ['#ba0c2f'], x: [['n', '#fff', .26, .36], ['n', '#00205b', .13, .36]] }],
    ['EE', 'Эстония', { h: ['#0072ce', '#000', '#fff'] }],
    ['LV', 'Латвия', { h: [['#9e3039', 2], ['#fff', 1], ['#9e3039', 2]] }],
    ['LT', 'Литва', { h: ['#fdb913', '#006a44', '#c1272d'] }],
    ['TR', 'Турция', { h: ['#e30a17'], x: [['c', .38, .5, .25, '#fff'], ['c', .44, .5, .2, '#e30a17'], ['s', .62, .5, .1, '#fff']] }],
    ['IL', 'Израиль', { h: [['#fff', 1], ['#0038b8', 1], ['#fff', 5], ['#0038b8', 1], ['#fff', 1]] }],
    ['AE', 'ОАЭ', { h: ['#00732f', '#fff', '#000'], x: [['r', 0, 0, .25, 1, '#ff0000']] }],
    ['SA', 'Саудовская Аравия', { h: ['#006c35'], x: [['r', .25, .62, .5, .04, '#fff']] }],
    ['EG', 'Египет', { h: ['#ce1126', '#fff', '#000'], x: [['c', .5, .5, .09, '#c09300']] }],
    ['IN', 'Индия', { h: ['#ff9933', '#fff', '#138808'], x: [['c', .5, .5, .13, '#000080'], ['c', .5, .5, .1, '#fff'], ['c', .5, .5, .03, '#000080']] }],
    ['PK', 'Пакистан', { v: [['#fff', 1], ['#01411c', 3]], x: [['c', .6, .5, .24, '#fff'], ['c', .65, .44, .21, '#01411c'], ['s', .7, .42, .08, '#fff']] }],
    ['BD', 'Бангладеш', { h: ['#006a4e'], x: [['c', .45, .5, .3, '#f42a41']] }],
    ['ID', 'Индонезия', { h: ['#ce1126', '#fff'] }],
    ['VN', 'Вьетнам', { h: ['#da251d'], x: [['s', .5, .5, .3, '#ffff00']] }],
    ['TH', 'Таиланд', { h: [['#a51931', 1], ['#f4f5f8', 1], ['#2d2a4a', 2], ['#f4f5f8', 1], ['#a51931', 1]] }],
    ['PH', 'Филиппины', { h: ['#0038a8', '#ce1126'], x: [['t', '#fff', .45], ['c', .15, .5, .08, '#fcd116']] }],
    ['MM', 'Мьянма', { h: ['#fecb00', '#34b233', '#ea2839'], x: [['s', .5, .54, .32, '#fff']] }],
    ['CN', 'Китай', { h: ['#de2910'], x: [['s', .17, .27, .15, '#ffde00'], ['s', .33, .1, .05, '#ffde00'], ['s', .4, .2, .05, '#ffde00'], ['s', .4, .35, .05, '#ffde00'], ['s', .33, .45, .05, '#ffde00']] }],
    ['JP', 'Япония', { h: ['#fff'], x: [['c', .5, .5, .3, '#bc002d']] }],
    ['KR', 'Южная Корея', { h: ['#fff'], x: [['c', .5, .5, .25, '#0047a0'], ['c', .5, .38, .14, '#cd2e3a']] }],
    ['CA', 'Канада', { v: [['#d80621', 1], ['#fff', 2], ['#d80621', 1]], x: [['s', .5, .5, .22, '#d80621']] }],
    ['MX', 'Мексика', { v: ['#006847', '#fff', '#ce1126'], x: [['c', .5, .5, .1, '#8c5a2b']] }],
    ['BR', 'Бразилия', { h: ['#009c3b'], x: [['d', '#ffdf00'], ['c', .5, .5, .22, '#002776']] }],
    ['AR', 'Аргентина', { h: ['#74acdf', '#fff', '#74acdf'], x: [['c', .5, .5, .09, '#f6b40e']] }],
    ['CO', 'Колумбия', { h: [['#fcd116', 2], ['#003893', 1], ['#ce1126', 1]] }],
    ['NG', 'Нигерия', { v: ['#008751', '#fff', '#008751'] }],
    ['KE', 'Кения', { h: [['#000', 6], ['#fff', 1], ['#bb0000', 6], ['#fff', 1], ['#006600', 6]] }],
  ];

  function star(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  function stripes(ctx, x, y, w, h, list, vert) {
    const items = list.map(s => Array.isArray(s) ? s : [s, 1]);
    const sum = items.reduce((a, s) => a + s[1], 0);
    let p = 0;
    for (const [c, wt] of items) {
      ctx.fillStyle = c;
      const a = p / sum, b = (p + wt) / sum;
      if (vert) ctx.fillRect(x + w * a, y, w * (b - a) + .5, h);
      else ctx.fillRect(x, y + h * a, w, h * (b - a) + .5);
      p += wt;
    }
  }

  // точные флаги — одной картинкой 7×7 по 480×360, в порядке списка F (рисунки: flag-icons, MIT); пока она грузится — рисуем фигурами
  const sheet = new Image(); let ready = false; const wait = [];
  sheet.onload = () => { ready = true; wait.splice(0).forEach(f => f()); };
  sheet.src = 'flags.png';
  function draw(ctx, code, x, y, w, h) {
    const n = F.findIndex(f => f[0] === code), f = F[n];
    if (ready && f) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sheet, n % 7 * 480 + 1, (n / 7 | 0) * 360 + 1, 478, 358, x, y, w, h); ctx.restore(); return; }
    if (!f) { ctx.fillStyle = '#888'; ctx.fillRect(x, y, w, h); return; }
    const d = f[2];
    ctx.save();
    if (d.h) stripes(ctx, x, y, w, h, d.h, false);
    if (d.v) stripes(ctx, x, y, w, h, d.v, true);
    for (const e of d.x || []) {
      const k = e[0];
      if (k === 'c') { ctx.fillStyle = e[4]; ctx.beginPath(); ctx.arc(x + e[1] * w, y + e[2] * h, e[3] * h, 0, 7); ctx.fill(); }
      else if (k === 's') { ctx.fillStyle = e[4]; star(ctx, x + e[1] * w, y + e[2] * h, e[3] * h); }
      else if (k === 'r') { ctx.fillStyle = e[5]; ctx.fillRect(x + e[1] * w, y + e[2] * h, e[3] * w, e[4] * h); }
      else if (k === 't') { ctx.fillStyle = e[1]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + e[2] * w, y + h / 2); ctx.lineTo(x, y + h); ctx.fill(); }
      else if (k === 'd') { ctx.fillStyle = e[1]; ctx.beginPath(); ctx.moveTo(x + w * .08, y + h / 2); ctx.lineTo(x + w / 2, y + h * .1); ctx.lineTo(x + w * .92, y + h / 2); ctx.lineTo(x + w / 2, y + h * .9); ctx.fill(); }
      else if (k === 'n') { ctx.fillStyle = e[1]; const t = e[2] * h; ctx.fillRect(x, y + h / 2 - t / 2, w, t); ctx.fillRect(x + e[3] * w - t / 2, y, t, h); }
      else if (k === '+') { ctx.fillStyle = e[1]; const t = e[2] * h; ctx.fillRect(x, y + h / 2 - t / 2, w, t); ctx.fillRect(x + w / 2 - t / 2, y, t, h); }
      else if (k === 'x') { ctx.strokeStyle = e[1]; ctx.lineWidth = e[2] * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + h); ctx.moveTo(x + w, y); ctx.lineTo(x, y + h); ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
  }

  function main(code) {
    const f = F.find(f => f[0] === code); if (!f) return '#3a7bd5';
    const cols = [...(f[2].h || []), ...(f[2].v || [])].map(c => Array.isArray(c) ? c[0] : c);
    const sat = c => { const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c); if (!m) return 0; let h = m[1]; if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx < 40 ? 0 : (mx - mn) / mx; };
    const best = cols.slice().sort((a, b) => sat(b) - sat(a))[0];
    if (best && sat(best) > 0.2) return best.length === 4 ? '#' + best.slice(1).split('').map(x => x + x).join('') : best;
    const ex = (f[2].x || []).map(e => e[e.length - 1]).find(c => typeof c === 'string' && sat(c) > 0.2);
    return ex || '#2f6fd6';
  }
  const DIAL = {"RU": "7", "KZ": "7", "UZ": "998", "KG": "996", "TJ": "992", "AM": "374", "AZ": "994", "GE": "995", "BY": "375", "UA": "380", "MD": "373", "US": "1", "GB": "44", "DE": "49", "FR": "33", "IT": "39", "ES": "34", "PL": "48", "NL": "31", "PT": "351", "SE": "46", "FI": "358", "NO": "47", "EE": "372", "LV": "371", "LT": "370", "TR": "90", "IL": "972", "AE": "971", "SA": "966", "EG": "20", "IN": "91", "PK": "92", "BD": "880", "ID": "62", "VN": "84", "TH": "66", "PH": "63", "MM": "95", "CN": "86", "JP": "81", "KR": "82", "CA": "1", "MX": "52", "BR": "55", "AR": "54", "CO": "57", "NG": "234", "KE": "254"};
  window.FLAGS = { list: F.map(f => ({ code: f[0], name: f[1], dial: DIAL[f[0]] || '' })), draw, star, main, onready: f => ready ? f() : wait.push(f) };
})();
