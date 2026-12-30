/* Simulaties bij het project over mijn game. De werelddata (epoch-data.js) komt uit de echte terreincode. */
(function () {
  const W = window.WERELD, N = W.n;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const BIO = bytes(W.biome);
  const HGT = Float32Array.from(bytes(W.hoogte), b => b / 127.5 - 1);
  const NAMEN = ["Bos", "Woestijn", "Rots", "Moeras", "Gebergte"];
  const KLEUR = [[59, 112, 43], [199, 168, 77], [133, 133, 133], [43, 115, 105], [110, 104, 100]];
  const WATER = [51, 122, 191];
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

  /* Positie van de muis in canvas-pixels */
  function muis(cv, e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height];
  }
  /* Tekent een raster van N×N kleuren schermvullend op een canvas */
  const buffer = document.createElement("canvas");
  buffer.width = buffer.height = N;
  function raster(cv, kleurVan) {
    const b = buffer.getContext("2d"), img = b.createImageData(N, N);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
      const c = kleurVan(x, y, i);
      img.data.set([c[0], c[1], c[2], 255], i * 4);
    }
    b.putImageData(img, 0, 0);
    const g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(buffer, 0, 0, cv.width, cv.height);
    return g;
  }

  /* 1. Isometrische projectie */
  (function () {
    const cv = $("sim-iso"), g = cv.getContext("2d"), uit = $("uit-iso");
    const n = 8, OX = cv.width / 2, OY = 40;
    const naarScherm = (tx, ty) => [(tx - ty) * 32, (tx + ty) * 16];
    function teken(kies) {
      g.clearRect(0, 0, cv.width, cv.height);
      for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
        const [x, y] = naarScherm(tx, ty);
        g.beginPath();
        g.moveTo(OX + x, OY + y - 16); g.lineTo(OX + x + 32, OY + y);
        g.lineTo(OX + x, OY + y + 16); g.lineTo(OX + x - 32, OY + y); g.closePath();
        const aan = kies && kies[0] === tx && kies[1] === ty;
        g.fillStyle = aan ? "rgb(159,51,54)" : (tx + ty) % 2 ? "#cfdcbd" : "#dbe6cb";
        g.fill(); g.strokeStyle = "#8a9a74"; g.stroke();
      }
      g.fillStyle = "#4a443f"; g.font = "600 15px system-ui";
      g.fillText("tx ↘", OX + 190, OY + 80); g.fillText("↙ ty", OX - 220, OY + 80);
    }
    function kies(tx, ty) {
      const [x, y] = naarScherm(tx, ty);
      teken([tx, ty]);
      uit.innerHTML = `Tegel (${tx}, ${ty}) &rarr; scherm x = (${tx} &minus; ${ty}) &times; 32 = <strong>${x}</strong>, y = (${tx} + ${ty}) &times; 16 = <strong>${y}</strong>`;
    }
    cv.addEventListener("pointermove", e => {
      const [mx, my] = muis(cv, e), wx = mx - OX, wy = my - OY;
      /* omgekeerde projectie, zoals in het spel */
      const tx = Math.round(wx / 64 + wy / 32), ty = Math.round(wy / 32 - wx / 64);
      if (tx >= 0 && ty >= 0 && tx < n && ty < n) kies(tx, ty);
    });
    kies(5, 2);
  })();

  /* 2. Voronoi-gebieden */
  (function () {
    const cv = $("sim-voronoi"), uit = $("uit-voronoi");
    const echt = () => W.zaden.map(z => ({ x: z[0], y: z[1], b: z[2] }));
    let zaden = echt(), sleep = null;
    const naarCanvas = v => (v + W.half) / (2 * W.half) * cv.width;
    const naarWereld = p => p / cv.width * 2 * W.half - W.half;
    function teken() {
      const toonAfstand = $("vor-afstand").checked;
      const g = raster(cv, (px, py) => {
        const x = px * W.stap - W.half, y = py * W.stap - W.half;
        if (Math.max(Math.abs(x), Math.abs(y)) >= W.speel) return KLEUR[4];
        let d1 = 1e12, d2 = 1e12, b = 0;
        for (const z of zaden) {
          const d = (x - z.x) ** 2 + (y - z.y) ** 2;
          if (d < d1) { d2 = d1; d1 = d; b = z.b; } else if (d < d2) d2 = d;
        }
        if (!toonAfstand) return KLEUR[b];
        const rand = (Math.sqrt(d2) - Math.sqrt(d1)) / 2;
        return KLEUR[b].map(c => Math.round(c * (0.45 + 0.75 * clamp(rand / 70, 0, 1))));
      });
      for (const z of zaden) {
        g.beginPath(); g.arc(naarCanvas(z.x), naarCanvas(z.y), 7, 0, 7);
        g.fillStyle = "#fff"; g.fill(); g.lineWidth = 3; g.strokeStyle = rgb(KLEUR[z.b]); g.stroke();
      }
      uit.textContent = `${zaden.length} zaadpunten`;
    }
    cv.addEventListener("pointerdown", e => {
      const [mx, my] = muis(cv, e);
      sleep = zaden.find(z => Math.hypot(naarCanvas(z.x) - mx, naarCanvas(z.y) - my) < 16);
      if (!sleep) { sleep = { x: naarWereld(mx), y: naarWereld(my), b: +$("vor-type").value }; zaden.push(sleep); teken(); }
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener("pointermove", e => {
      if (!sleep) return;
      const [mx, my] = muis(cv, e);
      sleep.x = clamp(naarWereld(mx), -W.speel, W.speel); sleep.y = clamp(naarWereld(my), -W.speel, W.speel);
      teken();
    });
    cv.addEventListener("pointerup", () => sleep = null);
    $("vor-afstand").addEventListener("change", teken);
    $("vor-reset").addEventListener("click", () => { zaden = echt(); teken(); });
    teken();
  })();

  /* 3. Hoogtemodel en waterpeil */
  (function () {
    const cv = $("sim-hoogte"), uit = $("uit-hoogte"), peil = $("hgt-peil");
    const TINT = [[-1, [74, 112, 60]], [-.3, [140, 170, 90]], [.1, [210, 196, 130]], [.5, [160, 116, 78]], [1, [236, 232, 224]]];
    function tint(h) {
      let i = 1; while (i < TINT.length - 1 && h > TINT[i][0]) i++;
      const [a, ca] = TINT[i - 1], [b, cb] = TINT[i], t = clamp((h - a) / (b - a), 0, 1);
      return ca.map((c, k) => Math.round(c + (cb[k] - c) * t));
    }
    /* uitsnede van 200×200 tegels, vloeiend vergroot zodat het reliëf leesbaar is */
    const S = cv.width, CEL = 100, X0 = 70, Y0 = 70, veld = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const gx = X0 + x / S * CEL, gy = Y0 + y / S * CEL, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, i = iy * N + ix;
      veld[y * S + x] = (HGT[i] * (1 - fx) + HGT[i + 1] * fx) * (1 - fy) + (HGT[i + N] * (1 - fx) + HGT[i + N + 1] * fx) * fy;
    }
    const g = cv.getContext("2d"), img = g.createImageData(S, S);
    function teken() {
      const p = +peil.value, lijnen = $("hgt-lijnen").checked, klasse = h => Math.floor(h / .2);
      let nat = 0;
      for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
        const h = veld[i];
        let c;
        if (h < p) { nat++; c = WATER.map(v => v * clamp(1 - (p - h) * .6, .5, 1)); }
        else if (lijnen && ((x < S - 1 && klasse(veld[i + 1]) !== klasse(h)) || (y < S - 1 && klasse(veld[i + S]) !== klasse(h)))) c = [96, 70, 48];
        else c = tint(h);
        img.data.set([c[0], c[1], c[2], 255], i * 4);
      }
      g.putImageData(img, 0, 0);
      uit.innerHTML = `Waterpeil <strong>${p.toFixed(2)}</strong> &middot; ${Math.round(nat / veld.length * 100)}% onder water`;
    }
    peil.addEventListener("input", teken);
    $("hgt-lijnen").addEventListener("change", teken);
    teken();
  })();

  /* 4. Kaart met reliëfschaduw */
  (function () {
    const cv = $("sim-kaart"), uit = $("uit-kaart"), hoek = $("krt-hoek"), sterk = $("krt-sterkte");
    const drempel = b => b === 3 ? -.10 : b === 1 ? -.40 : -.25;
    const nat = i => BIO[i] !== 2 && BIO[i] !== 4 && HGT[i] < drempel(BIO[i]);
    const h = (x, y) => {
      x = clamp(x, 0, N - 1); y = clamp(y, 0, N - 1);
      const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, N - 1), y1 = Math.min(y0 + 1, N - 1), fx = x - x0, fy = y - y0;
      return (HGT[y0 * N + x0] * (1 - fx) + HGT[y0 * N + x1] * fx) * (1 - fy) + (HGT[y1 * N + x0] * (1 - fx) + HGT[y1 * N + x1] * fx) * fy;
    };
    function teken() {
      const a = +hoek.value * Math.PI / 180, lx = Math.sin(a) * Math.SQRT2, ly = -Math.cos(a) * Math.SQRT2;
      const s = +sterk.value, max = .13 * s / 2.6;
      raster(cv, (x, y, i) => {
        if (nat(i)) return WATER;
        const schaduw = clamp((h(x + lx, y + ly) - h(x - lx, y - ly)) * s, -max, max);
        return KLEUR[BIO[i]].map(c => Math.round(schaduw > 0 ? c + (255 - c) * schaduw : c * (1 + schaduw)));
      });
      const windstreek = ["N", "NO", "O", "ZO", "Z", "ZW", "W", "NW"][Math.round(hoek.value / 45) % 8];
      uit.innerHTML = `Licht uit <strong>${windstreek}</strong> (${hoek.value}&deg;) &middot; sterkte ${s.toFixed(1)}`;
    }
    hoek.addEventListener("input", teken);
    sterk.addEventListener("input", teken);
    $("krt-reset").addEventListener("click", () => { hoek.value = 315; sterk.value = 2.6; teken(); });
    teken();
  })();

  /* 5. Stukken (chunks) laden rond het beeld */
  (function () {
    const cv = $("sim-chunk"), g = cv.getContext("2d"), uit = $("uit-chunk");
    const C = 16, K = 10, PX = cv.width / (K * C);          /* 10×10 chunks van 16 tegels */
    const geladen = new Set(), wachtrij = [];
    let cx = 80, cy = 80, zelf = false, t = 0, zichtbaar = true;
    /* hoeken van een scherm van 1280×720 (+ marge van 6 tegels), teruggerekend naar tegels */
    const hoeken = marge => {
      const hw = 640 + marge * 32, hh = 360 + marge * 32;
      return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [cx + (x / 64 + y / 32) * .72, cy + (y / 32 - x / 64) * .72]);
    };
    function raakt(i, j, veelhoek) {
      const vierkant = [[i * C, j * C], [(i + 1) * C, j * C], [(i + 1) * C, (j + 1) * C], [i * C, (j + 1) * C]];
      return [[1, 0], [0, 1], [1, 1], [1, -1]].every(([ax, ay]) => {
        const a = vierkant.map(p => p[0] * ax + p[1] * ay), b = veelhoek.map(p => p[0] * ax + p[1] * ay);
        return Math.max(...a) >= Math.min(...b) && Math.max(...b) >= Math.min(...a);
      });
    }
    function pad(punten) {
      g.beginPath();
      punten.forEach(([x, y], k) => k ? g.lineTo(x * PX, y * PX) : g.moveTo(x * PX, y * PX));
      g.closePath();
    }
    function stap() {
      if (!zelf) { t += .006; cx = 80 + 48 * Math.cos(t); cy = 80 + 40 * Math.sin(t * 1.7); }
      const nodig = hoeken(6), ruim = hoeken(16);
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        const s = i + "," + j;
        if (raakt(i, j, nodig)) { if (!geladen.has(s) && !wachtrij.includes(s)) wachtrij.push(s); }
        else if (!raakt(i, j, ruim)) geladen.delete(s);      /* pas lossen met wat extra ruimte */
      }
      if (wachtrij.length) geladen.add(wachtrij.shift());    /* hooguit één stuk per beeld */
      g.fillStyle = "#e7e2da"; g.fillRect(0, 0, cv.width, cv.height);
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
        const s = i + "," + j;
        g.fillStyle = geladen.has(s) ? "#8fb56b" : wachtrij.includes(s) ? "#e8c25a" : "#e7e2da";
        g.fillRect(i * C * PX, j * C * PX, C * PX, C * PX);
        g.strokeStyle = "#b8b0a4"; g.lineWidth = 1; g.strokeRect(i * C * PX, j * C * PX, C * PX, C * PX);
      }
      pad(hoeken(0)); g.lineWidth = 3; g.strokeStyle = "rgb(159,51,54)"; g.stroke();
      pad(nodig); g.setLineDash([6, 5]); g.lineWidth = 1.5; g.stroke(); g.setLineDash([]);
      uit.innerHTML = `<strong>${geladen.size}</strong> van ${K * K} stukken geladen (${(geladen.size * C * C).toLocaleString("nl-BE")} van ${(K * K * C * C).toLocaleString("nl-BE")} tegels)`;
    }
    cv.addEventListener("pointermove", e => { const [mx, my] = muis(cv, e); zelf = true; cx = mx / PX; cy = my / PX; });
    cv.addEventListener("pointerleave", () => zelf = false);
    new IntersectionObserver(e => zichtbaar = e[0].isIntersecting).observe(cv);
    (function lus() { if (zichtbaar) stap(); requestAnimationFrame(lus); })();
    stap();
  })();
})();
