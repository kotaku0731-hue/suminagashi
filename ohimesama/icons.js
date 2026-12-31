/* ==========================================================
   ボタンの え（部屋と同じ立体を描いた icons.webp）と、えらぶ絵の 切り出し
   ========================================================== */
const UI = (() => {
  const C = 8, R = 6, NAMES3 = ["album", "castle", "camera", "room", "wand", "turn", "cup", "cake", "candle", "bear", "sofa", "can", "nose", "swing", "fountain", "dance", "throne", "note", "scope", "moon", "cloud", "piano", "step", "harp", "box", "drum", "skate", "snowman", "mug", "gift", "lights", "pony", "fruit0", "fruit1", "fruit2", "fruit3", "friend", "giftheart", "donut", "dress", "gate", "duck", "heart", "usagi", "neko", "show"], at = Object.fromEntries(NAMES3.map((n, i) => [n, [i % C, Math.floor(i / C)]]));
  const NAMES4 = ["kukki", "ice", "ninjin", "ball", "takara", "uma", "inu", "pen", "pega", "noru", "shabon", "picnic", "hanawa", "fuusen", "kagami", "suberi", "boat", "hanaya", "sori", "yukidama", "kamakura", "mic", "mokkin", "tsuri", "mochi", "kisha", "ehon", "mokuba", "tsumiki", "chikyuu", "ouji", "basha"], R4 = 4, at4 = Object.fromEntries(NAMES4.map((n, i) => [n, [i % C, Math.floor(i / C)]]));
  return {
    ic: k => { if (at4[k]) { const [x, y] = at4[k]; return `<b class="i3" style="background-image:url(icons2.webp);background-position:${x / (C - 1) * 100}% ${y / (R4 - 1) * 100}%"></b>`; } const [x, y] = at[k] || at.heart; return `<b class="i3" style="background-position:${x / (C - 1) * 100}% ${y / (R - 1) * 100}%"></b>`; },
    arrow: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M40,24L66,50L40,76" fill="none" stroke="#e0326f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    /* えらぶ絵：1枚の絵から、i番めの品・k番めの色を切り出す */
    pic: (slot, i, k) => { const h = SLOTS[slot][i].sheet; if (h !== undefined) return `<i class="pic" style="background-image:url(tray-hiro.webp);background-size:800% 300%;background-position:${k / 7 * 100}% ${h * 50}%"></i>`; /* ヒロインの おそろい（8色） */ const n = SLOTS[slot].filter(q => q.sheet === undefined).length, m = colsOf(slot, i).length; return `<i class="pic" style="background-image:url(tray-${slot}.webp);background-size:${m * 100}% ${n * 100}%;background-position:${m > 1 ? k / (m - 1) * 100 : 0}% ${i / (n - 1) * 100}%"></i>`; }
  };
})();
