/* ==========================================================
   ボタンの え（部屋と同じ立体を描いた icons.webp）と、えらぶ絵の 切り出し
   ========================================================== */
const UI = (() => {
  const C = 8, R = 6, NAMES3 = ["album", "castle", "camera", "room", "wand", "turn", "cup", "cake", "candle", "bear", "sofa", "can", "nose", "swing", "fountain", "dance", "throne", "note", "scope", "moon", "cloud", "piano", "step", "harp", "box", "drum", "skate", "snowman", "mug", "gift", "lights", "pony", "fruit0", "fruit1", "fruit2", "fruit3", "friend", "giftheart", "donut", "dress", "gate", "duck", "heart", "usagi", "neko", "show"], at = Object.fromEntries(NAMES3.map((n, i) => [n, [i % C, Math.floor(i / C)]]));
  const NAMES4 = ["kukki", "ice", "ninjin", "ball", "takara", "uma", "inu", "pen", "pega", "noru", "shabon", "picnic", "hanawa", "fuusen", "kagami", "suberi", "boat", "hanaya", "sori", "yukidama", "kamakura", "mic", "mokkin", "tsuri", "mochi", "kisha", "ehon", "mokuba", "tsumiki", "chikyuu", "ouji", "basha", "hori", "toro", "oto", "yama", "jio", "kino", "ryu", "shita", "mishi", "nuno", "ome", "show", "botan", "hasa", "kai", "iruka", "sakana", "otokai", "kura", "kushi", "iro", "kame", "kanran", "koppu", "parade", "hanabi", "watame", "wanage", "mimi", "tenisu", "uea", "raket", "remone", "hai", "tama", "ofuro", "basubo", "jetto", "taki", "ahiru", "awa", "gyunyu", "taoru"], R4 = 10, at4 = Object.fromEntries(NAMES4.map((n, i) => [n, [i % C, Math.floor(i / C)]]));
  return {
    ic: k => { if (at4[k]) { const [x, y] = at4[k]; return `<b class="i3" style="background-image:url(icons2.webp);background-position:${x / (C - 1) * 100}% ${y / (R4 - 1) * 100}%"></b>`; } const [x, y] = at[k] || at.heart; return `<b class="i3" style="background-position:${x / (C - 1) * 100}% ${y / (R - 1) * 100}%"></b>`; },
    arrow: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40,24L66,50L40,76" fill="none" stroke="#e0326f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    /* 宝石の絵（hoseki.webp：1段め 石と宝石ばこ、2段め わくに はめた石、3段め てづくりの土台） */
    hs: (x, y) => `background-image:url(hoseki.webp);background-size:900% 300%;background-position:${x * 12.5}% ${y * 50}%`, gem: k => `<b class="i3" style="${UI.hs(k, 0)}"></b>`, hako: () => `<b class="i3" style="${UI.hs(8, 0)}"></b>`,
    /* はる物・つめ・指輪の絵（deco.webp：12列×3段） */
    dc: (x, y) => `<b class="i3" style="background-image:url(deco.webp);background-size:1200% 300%;background-position:${x / 11 * 100}% ${y * 50}%"></b>`,
    /* じぶんで つくる ドレスの絵（shitate.webp：12列×8段。0-3段＝形×色、4 色、5 もよう、6 かざり、7 リボン） */
    shs: (x, y) => `background-image:url(shitate.webp);background-size:1200% 800%;background-position:${x / 11 * 100}% ${y / 7 * 100}%`, sh: (x, y) => `<b class="i3" style="${UI.shs(x, y)}"></b>`, shi: k => { const q = SHI.dec(k); return `<i class="pic te" style="${UI.shs(q[1], q[0])}"><b style="left:60%;top:60%;width:40%;${UI.shs(q[4], 7)}"></b>${q[2] ? `<b style="left:0;top:62%;width:36%;${UI.shs(q[2], 5)}"></b>` : ''}</i>`; },
    te: (slot, k) => slot === 'dress' ? UI.shi(k) : `<i class="pic te" style="${UI.hs(slot === 'neck' ? 0 : 1, 2)}">${UI.TEP[slot].map(([x, y, w, r], i) => [x, y, w, r, HOSE.dec(k)[i]]).reverse().map(([x, y, w, r, q]) => `<b style="left:${x - w / 2}%;top:${y - w / 2}%;width:${w}%;transform:rotate(${r}deg);${UI.hs(q, 1)}"></b>`).join('')}</i>`,
    TEP: { neck: [[50, 78.5, 36.2, 0], [25.1, 63.4, 27.4, 5], [75.7, 63.8, 27.5, -5], [16, 44, 21.1, 7], [82.6, 43.8, 21, -8]], head: [[50, 30.9, 26.8, 0], [28.4, 38.6, 21.5, -18], [71.6, 38.6, 21.5, 18], [12.4, 49.6, 17.6, -34], [87.6, 49.6, 17.6, 34]] },
    /* ねこの品物の絵（neko.webp：6列×5段） */
    nk: i => `<b class="i3" style="background-image:url(neko.webp);background-size:600% 500%;background-position:${i % 6 * 20}% ${Math.floor(i / 6) * 25}%"></b>`,
    /* えらぶ絵：1枚の絵から、i番めの品・k番めの色を切り出す */
    pic: (slot, i, k) => { if (SLOTS[slot][i].te) return UI.te(slot, k); const h = SLOTS[slot][i].sheet; if (h !== undefined) return `<i class="pic" style="background-image:url(tray-${h > 2 ? 'hohi' : 'hiro'}.webp);background-size:800% 300%;background-position:${k / 7 * 100}% ${h % 3 * 50}%"></i>`; /* ヒロインの おそろい（8色） */ const n = SLOTS[slot].filter(q => q.sheet === undefined && !q.te).length, m = colsOf(slot, i).length; return `<i class="pic" style="background-image:url(tray-${slot}.webp);background-size:${m * 100}% ${n * 100}%;background-position:${m > 1 ? k / (m - 1) * 100 : 0}% ${i / (n - 1) * 100}%"></i>`; }
  };
})();
