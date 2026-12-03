/* =========================================================
   💻 قسم التقنية والتحويلات الإضافية (8 أدوات) — tools-tech.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  // =========================================================
  // محرك توليد رمز QR بدون إنترنت (Pure JS — الإصدارات 1 إلى 9 — EC Level M)
  // =========================================================
  const QRGenerator = (function () {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

    function rsGenerator(ecCount) {
      let poly = [1];
      for (let i = 0; i < ecCount; i++) {
        const next = new Array(poly.length + 1).fill(0);
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], EXP[i]);
        }
        poly = next;
      }
      return poly;
    }

    function rsRemainder(data, ecCount) {
      const gen = rsGenerator(ecCount);
      const res = data.concat(new Array(ecCount).fill(0));
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 1; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    // مواصفات الإصدارات 1–9 عند مستوى تصحيح الخطأ M (يدعم حتى 180 بايت UTF-8)
    const VERSIONS = [
      null,
      { size: 21, dataCw: 16, ecPerBlock: 10, blocks: [[1, 16]], align: [] },
      { size: 25, dataCw: 28, ecPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
      { size: 29, dataCw: 44, ecPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
      { size: 33, dataCw: 64, ecPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
      { size: 37, dataCw: 86, ecPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
      { size: 41, dataCw: 108, ecPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
      { size: 45, dataCw: 124, ecPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
      { size: 49, dataCw: 154, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
      { size: 53, dataCw: 182, ecPerBlock: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] }
    ];

    const MASKS = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    ];

    function formatBits(mask) {
      // EC Level M = 00
      const data = mask & 7;
      let d = data << 10;
      for (let i = 4; i >= 0; i--) {
        if ((d >> (i + 10)) & 1) d ^= 0x537 << i;
      }
      return ((data << 10) | d) ^ 0x5412;
    }

    function versionBits(v) {
      let d = v << 12;
      for (let i = 5; i >= 0; i--) {
        if ((d >> (i + 12)) & 1) d ^= 0x1f25 << i;
      }
      return (v << 12) | d;
    }

    function scoreMatrix(m, size) {
      let penalty = 0;
      // 1. تكرار الألوان في الصفوف والأعمدة
      for (let r = 0; r < size; r++) {
        let runR = 1, runC = 1;
        for (let c = 1; c < size; c++) {
          if (m[r][c] === m[r][c - 1]) {
            runR++;
            if (runR === 5) penalty += 3;
            else if (runR > 5) penalty += 1;
          } else runR = 1;

          if (m[c][r] === m[c - 1][r]) {
            runC++;
            if (runC === 5) penalty += 3;
            else if (runC > 5) penalty += 1;
          } else runC = 1;
        }
      }
      // 2. مربعات 2×2 متشابهة
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = m[r][c];
          if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) penalty += 3;
        }
      }
      // 3. توازن المربعات السوداء والبيضاء
      let dark = 0;
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (m[r][c]) dark++;
      const pct = (dark * 100) / (size * size);
      penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return penalty;
    }

    function generate(text) {
      const bytes = Array.from(new TextEncoder().encode(text));
      let ver = -1;
      for (let v = 1; v < VERSIONS.length; v++) {
        if (bytes.length <= VERSIONS[v].dataCw - 2) {
          ver = v;
          break;
        }
      }
      if (ver === -1) {
        throw new Error("النص طويل جداً (الحد الأقصى 180 بايت)");
      }

      const cfg = VERSIONS[ver];
      const size = cfg.size;

      // بناء تدفق البتات (Byte Mode: 0100)
      const bits = [];
      const pushBits = (val, len) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      };
      pushBits(0b0100, 4);
      pushBits(bytes.length, 8);
      bytes.forEach((b) => pushBits(b, 8));

      const maxBits = cfg.dataCw * 8;
      for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const dataBytes = [];
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
        dataBytes.push(byte);
      }

      let padToggle = 0;
      while (dataBytes.length < cfg.dataCw) {
        dataBytes.push(padToggle % 2 === 0 ? 0xec : 0x11);
        padToggle++;
      }

      // تقسيم الكتل وحساب Reed-Solomon
      const blocks = [];
      let offset = 0;
      cfg.blocks.forEach(([count, len]) => {
        for (let i = 0; i < count; i++) {
          const slice = dataBytes.slice(offset, offset + len);
          offset += len;
          blocks.push({ data: slice, ec: rsRemainder(slice, cfg.ecPerBlock) });
        }
      });

      const finalBytes = [];
      const maxDataLen = Math.max(...blocks.map((b) => b.data.length));
      for (let i = 0; i < maxDataLen; i++) {
        blocks.forEach((b) => {
          if (i < b.data.length) finalBytes.push(b.data[i]);
        });
      }
      for (let i = 0; i < cfg.ecPerBlock; i++) {
        blocks.forEach((b) => finalBytes.push(b.ec[i]));
      }

      const finalBits = [];
      finalBytes.forEach((b) => {
        for (let i = 7; i >= 0; i--) finalBits.push((b >> i) & 1);
      });

      // بناء المصفوفة الأساسية والوحدات الوظيفية
      const base = Array.from({ length: size }, () => new Uint8Array(size));
      const reserved = Array.from({ length: size }, () => new Uint8Array(size));

      const setFunc = (r, c, val) => {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        base[r][c] = val ? 1 : 0;
        reserved[r][c] = 1;
      };

      const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const r = r0 + dr, c = c0 + dc;
            if (r < 0 || c < 0 || r >= size || c >= size) continue;
            const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const dark =
              inBox &&
              (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
            setFunc(r, c, dark);
          }
        }
      };

      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      // أنماط المحاذاة
      for (const r of cfg.align) {
        for (const c of cfg.align) {
          if (reserved[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunc(r + dr, c + dc, dark);
            }
          }
        }
      }

      // خطوط التوقيت
      for (let i = 8; i < size - 8; i++) {
        if (!reserved[6][i]) setFunc(6, i, i % 2 === 0);
        if (!reserved[i][6]) setFunc(i, 6, i % 2 === 0);
      }

      // النقطة السوداء الثابتة وحجز مواقع Format Info
      setFunc(size - 8, 8, 1);
      for (let i = 0; i < 9; i++) {
        if (!reserved[8][i]) setFunc(8, i, 0);
        if (!reserved[i][8]) setFunc(i, 8, 0);
      }
      for (let i = 0; i < 8; i++) {
        setFunc(8, size - 1 - i, 0);
        if (i < 7) setFunc(size - 1 - i, 8, 0);
      }

      // معلومات الإصدار (للإصدار 7 فأعلى)
      if (ver >= 7) {
        const vb = versionBits(ver);
        for (let i = 0; i < 18; i++) {
          const bit = (vb >> i) & 1;
          const a = size - 11 + (i % 3);
          const b = Math.floor(i / 3);
          setFunc(b, a, bit);
          setFunc(a, b, bit);
        }
      }

      // توزيع البتات بمسار متعرّج
      let bitIdx = 0;
      let up = true;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = up ? size - 1 - step : step;
          for (let d = 0; d < 2; d++) {
            const c = col - d;
            if (!reserved[r][c]) {
              base[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
            }
          }
        }
        up = !up;
      }

      // اختيار أفضل قناع (Mask 0..7)
      let bestMatrix = null;
      let bestScore = Infinity;

      for (let mask = 0; mask < 8; mask++) {
        const m = base.map((row) => Uint8Array.from(row));
        const fn = MASKS[mask];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!reserved[r][c] && fn(r, c)) m[r][c] ^= 1;
          }
        }

        // كتابة Format Info
        const fb = formatBits(mask);
        const hCols = [0, 1, 2, 3, 4, 5, 7, 8];
        const vRows = [7, 5, 4, 3, 2, 1, 0];
        for (let i = 0; i < 8; i++) m[8][hCols[i]] = (fb >> (14 - i)) & 1;
        for (let i = 0; i < 7; i++) m[vRows[i]][8] = (fb >> (6 - i)) & 1;
        for (let i = 0; i < 7; i++) m[size - 1 - i][8] = (fb >> (14 - i)) & 1;
        for (let i = 0; i < 8; i++) m[8][size - 8 + i] = (fb >> (7 - i)) & 1;

        const sc = scoreMatrix(m, size);
        if (sc < bestScore) {
          bestScore = sc;
          bestMatrix = m;
        }
      }

      return { matrix: bestMatrix, size, version: ver };
    }

    return { generate };
  })();

  // =========================================================
  // تسجيل قسم التقنية والتحويلات الإضافية (8 أدوات)
  // =========================================================
  ToolboxEngine.registerGroup({
    id: "tech",
    name: "التقنية والتحويلات الإضافية",
    icon: "💻",
    tools: [
      /* 19. محوّل الأنظمة العددية */
      {
        id: "base-conv",
        title: "محوّل الأنظمة العددية",
        shortTitle: "الأنظمة العددية (Bin/Hex)",
        subtitle: "تحويل فوري بين العشري (Dec)، الثنائي (Bin)، الثماني (Oct)، والسداسي عشر (Hex)",
        keywords: "نظام عددي ثنائي عشري ثماني سداسي عشر binary hex dec oct برمجة حاسوب",
        html: `
          <div class="card">
            <div class="field">
              <label>العشري — Decimal (الأساس 10)</label>
              <input type="text" data-b="10" class="tbx-mono" value="255" placeholder="0-9">
            </div>
            <div class="field">
              <label>الثنائي — Binary (الأساس 2)</label>
              <input type="text" data-b="2" class="tbx-mono" value="11111111" placeholder="0, 1">
            </div>
            <div class="field">
              <label>الثماني — Octal (الأساس 8)</label>
              <input type="text" data-b="8" class="tbx-mono" value="377" placeholder="0-7">
            </div>
            <div class="field">
              <label>السداسي عشر — Hexadecimal (الأساس 16)</label>
              <input type="text" data-b="16" class="tbx-mono" value="FF" placeholder="0-9, A-F">
            </div>

            <div class="tbx-kv-list">
              <div class="tbx-kv-item">
                <span>الثنائي مجمّعاً (كل 4 بت)</span>
                <strong class="tbx-mono" data-out="groupedBin">1111 1111</strong>
              </div>
              <div class="tbx-kv-item">
                <span>عدد البتات المطلوبة</span>
                <strong data-out="bitLen">8 بت (1 بايت)</strong>
              </div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="clear">مسح الكل</button>
            </div>
          </div>
        `,
        init(root, h) {
          const patterns = {
            2: /^[01]+$/,
            8: /^[0-7]+$/,
            10: /^[0-9]+$/,
            16: /^[0-9a-fA-F]+$/
          };

          function groupBin(binStr) {
            const padLen = Math.ceil(binStr.length / 4) * 4;
            const padded = binStr.padStart(padLen, "0");
            return padded.match(/.{1,4}/g).join(" ");
          }

          function updateFrom(base, raw) {
            const clean = h.normalizeDigits(raw).replace(/\s+/g, "").toUpperCase();
            if (!clean) {
              h.qa("[data-b]").forEach((i) => {
                if (Number(i.dataset.b) !== base) i.value = "";
              });
              h.q('[data-out="groupedBin"]').textContent = "—";
              h.q('[data-out="bitLen"]').textContent = "—";
              return;
            }

            if (!patterns[base].test(clean)) return;

            let val;
            try {
              const prefix = base === 2 ? "0b" : base === 8 ? "0o" : base === 16 ? "0x" : "";
              val = BigInt(prefix + clean);
            } catch {
              return;
            }

            const bin = val.toString(2);
            const outputs = {
              10: val.toString(10),
              2: bin,
              8: val.toString(8),
              16: val.toString(16).toUpperCase()
            };

            h.qa("[data-b]").forEach((inp) => {
              const b = Number(inp.dataset.b);
              if (b !== base) inp.value = outputs[b];
            });

            h.q('[data-out="groupedBin"]').textContent = groupBin(bin);
            const bytes = Math.ceil(bin.length / 8);
            h.q('[data-out="bitLen"]').textContent = `${bin.length} بت (${bytes} بايت)`;
          }

          h.qa("[data-b]").forEach((inp) => {
            inp.addEventListener("input", () => updateFrom(Number(inp.dataset.b), inp.value));
          });

          h.q('[data-act="clear"]').addEventListener("click", () => {
            h.qa("[data-b]").forEach((i) => (i.value = ""));
            h.q('[data-out="groupedBin"]').textContent = "—";
            h.q('[data-out="bitLen"]').textContent = "—";
          });

          updateFrom(10, "255");
        }
      },

      /* 20. منتقي ومحوّل الألوان (Color Picker) */
      {
        id: "color-picker",
        title: "منتقي ومحوّل الألوان",
        shortTitle: "منتقي ومحوّل الألوان",
        subtitle: "حوّل فوراً بين HEX و RGB و HSL مع معاينة اللون ونسخ الكود",
        keywords: "الوان لون hex rgb hsl تصميم واجهات كود لون picker",
        html: `
          <div class="card">
            <div class="tbx-color-preview" data-out="preview">#4F67FF</div>

            <div class="tbx-color-picker-row">
              <input type="color" data-f="picker" value="#4f67ff" aria-label="اختيار لون">
              <input type="text" data-f="hex" class="tbx-mono" value="#4F67FF" placeholder="#4F67FF" style="flex:1;min-height:46px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--line);background:var(--surface-2);font-weight:700;">
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>الأحمر (R: 0–255)</label>
                <input type="number" data-f="r" inputmode="numeric" min="0" max="255" value="79">
              </div>
              <div class="field">
                <label>الأخضر (G: 0–255)</label>
                <input type="number" data-f="g" inputmode="numeric" min="0" max="255" value="103">
              </div>
              <div class="field">
                <label>الأزرق (B: 0–255)</label>
                <input type="number" data-f="b" inputmode="numeric" min="0" max="255" value="255">
              </div>
            </div>

            <div class="tbx-kv-list">
              <div class="tbx-kv-item">
                <span>HEX</span>
                <strong class="tbx-mono" data-out="hexVal">#4F67FF</strong>
              </div>
              <div class="tbx-kv-item">
                <span>RGB</span>
                <strong class="tbx-mono" data-out="rgbVal">rgb(79, 103, 255)</strong>
              </div>
              <div class="tbx-kv-item">
                <span>HSL</span>
                <strong class="tbx-mono" data-out="hslVal">hsl(232, 100%, 65%)</strong>
              </div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary tbx-btn-sm" data-copy="hexVal">نسخ HEX</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-copy="rgbVal">نسخ RGB</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-copy="hslVal">نسخ HSL</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="random">🎲 عشوائي</button>
            </div>

            <div class="section-divider"><span>ألوان سريعة شائعة (بما فيها ألوان الوضع الداكن)</span></div>
            <div class="tbx-swatch-grid" data-wrap="swatches"></div>
          </div>
        `,
        init(root, h) {
          const swatches = [
            "#1E1E1E", "#2B2B2B", "#0B0D14", "#4F67FF", "#2FD68E", "#FFB84D",
            "#FF6B7A", "#A78BFA", "#38BDF8", "#F97316", "#EC4899", "#FFFFFF"
          ];

          h.q('[data-wrap="swatches"]').innerHTML = swatches
            .map((c) => `<button type="button" class="tbx-swatch" data-swatch="${c}" style="background:${c}" title="${c}"></button>`)
            .join("");

          function rgbToHex(r, g, b) {
            return (
              "#" +
              [r, g, b]
                .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
                .join("")
                .toUpperCase()
            );
          }

          function rgbToHsl(r, g, b) {
            r /= 255; g /= 255; b /= 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b);
            let hVal = 0, s = 0;
            const l = (max + min) / 2;
            if (max !== min) {
              const d = max - min;
              s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
              if (max === r) hVal = ((g - b) / d + (g < b ? 6 : 0)) / 6;
              else if (max === g) hVal = ((b - r) / d + 2) / 6;
              else hVal = ((r - g) / d + 4) / 6;
            }
            return `hsl(${Math.round(hVal * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
          }

          function applyRgb(r, g, b, skipHexInput = false) {
            r = Math.max(0, Math.min(255, Math.round(r)));
            g = Math.max(0, Math.min(255, Math.round(g)));
            b = Math.max(0, Math.min(255, Math.round(b)));

            const hex = rgbToHex(r, g, b);
            const rgb = `rgb(${r}, ${g}, ${b})`;
            const hsl = rgbToHsl(r, g, b);
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;

            const prev = h.q('[data-out="preview"]');
            prev.style.backgroundColor = hex;
            prev.style.color = lum > 155 ? "#0b0d14" : "#ffffff";
            prev.textContent = hex;

            h.q('[data-f="picker"]').value = hex.toLowerCase();
            if (!skipHexInput) h.q('[data-f="hex"]').value = hex;
            h.q('[data-f="r"]').value = r;
            h.q('[data-f="g"]').value = g;
            h.q('[data-f="b"]').value = b;

            h.q('[data-out="hexVal"]').textContent = hex;
            h.q('[data-out="rgbVal"]').textContent = rgb;
            h.q('[data-out="hslVal"]').textContent = hsl;
          }

          function parseHex(str) {
            let s = str.trim().replace(/^#/, "");
            if (s.length === 3) s = s.split("").map((c) => c + c).join("");
            if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
            return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
          }

          h.q('[data-f="picker"]').addEventListener("input", (e) => {
            const rgb = parseHex(e.target.value);
            if (rgb) applyRgb(...rgb);
          });

          h.q('[data-f="hex"]').addEventListener("input", (e) => {
            const rgb = parseHex(e.target.value);
            if (rgb) applyRgb(...rgb, true);
          });

          h.on('[data-f="r"], [data-f="g"], [data-f="b"]', "input", () => {
            applyRgb(h.num('[data-f="r"]'), h.num('[data-f="g"]'), h.num('[data-f="b"]'));
          });

          h.qa("[data-swatch]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const rgb = parseHex(btn.dataset.swatch);
              if (rgb) applyRgb(...rgb);
            });
          });

          h.qa("[data-copy]").forEach((btn) => {
            btn.addEventListener("click", () => h.copy(h.q(`[data-out="${btn.dataset.copy}"]`).textContent));
          });

          h.q('[data-act="random"]').addEventListener("click", () => {
            applyRgb(Math.random() * 255, Math.random() * 255, Math.random() * 255);
          });

          applyRgb(79, 103, 255);
        }
      },

      /* 21. حاسبة وقت تحميل الملفات */
      {
        id: "download-time",
        title: "حاسبة وقت تحميل الملفات",
        shortTitle: "وقت تحميل الملفات",
        subtitle: "احسب الوقت المتوقع لتحميل لعبة أو فيلم أو نسخة احتياطية حسب سرعة الإنترنت",
        keywords: "تحميل انترنت سرعة ملف جيجا ميجا بت بايت mbps وقت تنزيل",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>حجم الملف</label>
                <div class="input-combo">
                  <input type="number" data-f="size" inputmode="decimal" value="10" min="0" step="any">
                  <select data-f="sizeUnit">
                    <option value="MB">MB</option>
                    <option value="GB" selected>GB</option>
                    <option value="TB">TB</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>سرعة الإنترنت</label>
                <div class="input-combo">
                  <input type="number" data-f="speed" inputmode="decimal" value="40" min="0.1" step="any">
                  <select data-f="speedUnit">
                    <option value="Mbps" selected>Mbps (ميجابت)</option>
                    <option value="MBps">MB/s (ميجابايت)</option>
                    <option value="Gbps">Gbps (جيجابت)</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="chip-presets">
              <span>سرعات اشتراك شائعة:</span>
              <button type="button" class="preset-chip" data-sp="15">15 Mbps</button>
              <button type="button" class="preset-chip" data-sp="35">35 Mbps</button>
              <button type="button" class="preset-chip" data-sp="50">50 Mbps</button>
              <button type="button" class="preset-chip" data-sp="100">100 Mbps</button>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الوقت المتوقع للتحميل</span>
              <strong class="hero-value hero-sm" data-out="time">34 دقيقة و 8 ثوانٍ</strong>
              <div class="hero-sub-grid">
                <div><small>سرعة التحميل الفعلية</small><b data-out="mbps">5.00 MB/s</b></div>
                <div><small>الحجم بالميجابايت</small><b data-out="totalMb">10,240 MB</b></div>
                <div><small>مع كفاءة واقعية (85%)</small><b data-out="realTime">40 دقيقة و 10 ثوانٍ</b></div>
                <div><small>المدة بالثواني</small><b data-out="secs">2,048 ثانية</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function formatDur(sec) {
            if (!Number.isFinite(sec) || sec <= 0) return "أقل من ثانية";
            sec = Math.round(sec);
            const d = Math.floor(sec / 86400);
            const hr = Math.floor((sec % 86400) / 3600);
            const min = Math.floor((sec % 3600) / 60);
            const s = sec % 60;
            const parts = [];
            if (d) parts.push(`${d} يوم`);
            if (hr) parts.push(`${hr} ساعة`);
            if (min) parts.push(`${min} دقيقة`);
            if (s || !parts.length) parts.push(`${s} ثانية`);
            return parts.join(" و ");
          }

          function calc() {
            const size = Math.max(0, h.num('[data-f="size"]'));
            const sUnit = h.q('[data-f="sizeUnit"]').value;
            const speed = Math.max(0, h.num('[data-f="speed"]'));
            const spUnit = h.q('[data-f="speedUnit"]').value;

            const totalMb = sUnit === "TB" ? size * 1048576 : sUnit === "GB" ? size * 1024 : size;
            let mbPerSec = 0;
            if (spUnit === "Mbps") mbPerSec = speed / 8;
            else if (spUnit === "Gbps") mbPerSec = (speed * 1000) / 8;
            else mbPerSec = speed;

            h.q('[data-out="totalMb"]').textContent = `${h.fmt(totalMb, 1)} MB`;
            h.q('[data-out="mbps"]').textContent = `${h.fmt(mbPerSec, 2)} MB/s`;

            if (mbPerSec <= 0 || totalMb <= 0) {
              h.q('[data-out="time"]').textContent = "—";
              h.q('[data-out="realTime"]').textContent = "—";
              h.q('[data-out="secs"]').textContent = "—";
              return;
            }

            const secs = totalMb / mbPerSec;
            h.q('[data-out="time"]').textContent = formatDur(secs);
            h.q('[data-out="realTime"]').textContent = formatDur(secs / 0.85);
            h.q('[data-out="secs"]').textContent = `${h.fmt(Math.round(secs), 0)} ثانية`;
          }

          h.on("input, select", "input change", calc);
          h.qa("[data-sp]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="speedUnit"]').value = "Mbps";
              h.q('[data-f="speed"]').value = btn.dataset.sp;
              calc();
            });
          });
          calc();
        }
      },

      /* 22. مولّد وفاحص كلمات المرور */
      {
        id: "password-gen",
        title: "مولّد وفاحص كلمات المرور",
        shortTitle: "مولّد وفاحص كلمات السر",
        subtitle: "أنشئ كلمات مرور قوية وعشوائية تماماً وافحص قوة أي كلمة مرور محلياً",
        keywords: "كلمة مرور باسورد password امان حماية توليد عشوائي",
        html: `
          <div class="card">
            <div class="tbx-output-box" style="margin-top:0;">
              <label>كلمة المرور (يمكنك كتابة أي كلمة لفحص قوتها أيضاً)</label>
              <input type="text" data-f="pwd" class="tbx-mono" style="width:100%;min-height:46px;padding:10px 12px;border-radius:var(--radius-xs);border:1px solid var(--line);background:var(--surface);font-size:17px;font-weight:700;" autocomplete="off" spellcheck="false">
              <div class="tbx-meter-track"><div class="tbx-meter-fill" data-out="bar"></div></div>
              <div style="display:flex;justify-content:space-between;font-size:12px;">
                <strong data-out="strength">—</strong>
                <span style="color:var(--muted)" data-out="entropy">—</span>
              </div>
            </div>

            <div class="tbx-range-wrap">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:6px;">
                <span>طول كلمة المرور</span>
                <span style="color:var(--accent-bright)" data-out="lenLbl">16 حرفاً</span>
              </div>
              <input type="range" data-f="len" min="6" max="40" value="16">
            </div>

            <div class="tbx-check-grid">
              <label class="tbx-check-pill"><input type="checkbox" data-opt="upper" checked> أحرف كبيرة (A–Z)</label>
              <label class="tbx-check-pill"><input type="checkbox" data-opt="lower" checked> أحرف صغيرة (a–z)</label>
              <label class="tbx-check-pill"><input type="checkbox" data-opt="nums" checked> أرقام (0–9)</label>
              <label class="tbx-check-pill"><input type="checkbox" data-opt="syms" checked> رموز (!@#$%)</label>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="gen">⚡ توليد كلمة مرور قوية</button>
              <button type="button" class="tbx-btn" data-act="copy">📋 نسخ</button>
            </div>
          </div>
        `,
        init(root, h) {
          const SETS = {
            upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
            lower: "abcdefghijkmnopqrstuvwxyz",
            nums: "23456789",
            syms: "!@#$%^&*()-_=+[]{}?"
          };

          function randInt(max) {
            if (window.crypto && crypto.getRandomValues) {
              const arr = new Uint32Array(1);
              crypto.getRandomValues(arr);
              return arr[0] % max;
            }
            return Math.floor(Math.random() * max);
          }

          function evaluate(pwd) {
            const bar = h.q('[data-out="bar"]');
            if (!pwd) {
              bar.style.width = "0%";
              h.q('[data-out="strength"]').textContent = "أدخل أو ولّد كلمة مرور";
              h.q('[data-out="entropy"]').textContent = "0 بت";
              return;
            }

            let pool = 0;
            if (/[a-z]/.test(pwd)) pool += 26;
            if (/[A-Z]/.test(pwd)) pool += 26;
            if (/[0-9]/.test(pwd)) pool += 10;
            if (/[^a-zA-Z0-9]/.test(pwd)) pool += 32;
            const entropy = pwd.length * Math.log2(Math.max(pool, 1));

            let label = "ضعيفة جداً", color = "var(--red)", pct = 20;
            if (entropy >= 80) { label = "قوية جداً 🔒"; color = "var(--green)"; pct = 100; }
            else if (entropy >= 60) { label = "قوية ✅"; color = "#22b573"; pct = 78; }
            else if (entropy >= 40) { label = "متوسطة ⚠️"; color = "var(--amber)"; pct = 52; }
            else if (entropy >= 25) { label = "ضعيفة"; color = "#f97316"; pct = 32; }

            bar.style.width = `${pct}%`;
            bar.style.background = color;
            h.q('[data-out="strength"]').textContent = label;
            h.q('[data-out="entropy"]').textContent = `العشوائية: ${Math.round(entropy)} بت`;
          }

          function generate() {
            const len = Number(h.q('[data-f="len"]').value) || 16;
            const active = Object.keys(SETS).filter((k) => h.q(`[data-opt="${k}"]`).checked);
            if (!active.length) {
              h.toast("اختر نوع أحرف واحد على الأقل");
              return;
            }

            const allChars = active.map((k) => SETS[k]).join("");
            const chars = [];
            active.forEach((k) => {
              const s = SETS[k];
              chars.push(s[randInt(s.length)]);
            });
            while (chars.length < len) {
              chars.push(allChars[randInt(allChars.length)]);
            }
            // خلط Fisher-Yates
            for (let i = chars.length - 1; i > 0; i--) {
              const j = randInt(i + 1);
              [chars[i], chars[j]] = [chars[j], chars[i]];
            }

            const pwd = chars.join("");
            h.q('[data-f="pwd"]').value = pwd;
            evaluate(pwd);
          }

          h.q('[data-f="len"]').addEventListener("input", (e) => {
            h.q('[data-out="lenLbl"]').textContent = `${e.target.value} حرفاً`;
            generate();
          });

          h.on('[data-opt]', "change", generate);
          h.q('[data-f="pwd"]').addEventListener("input", (e) => evaluate(e.target.value));
          h.q('[data-act="gen"]').addEventListener("click", generate);
          h.q('[data-act="copy"]').addEventListener("click", () => h.copy(h.q('[data-f="pwd"]').value));

          generate();
        }
      },

      /* 23. عدّاد النصوص والكلمات */
      {
        id: "text-counter",
        title: "عدّاد النصوص والكلمات",
        shortTitle: "عدّاد النصوص والكلمات",
        subtitle: "احسب عدد الكلمات والأحرف والأسطر ووقت القراءة ونظّف المسافات الزائدة",
        keywords: "نص كلمات حروف عداد قراءة مقال فقرات اسطر تنظيف",
        html: `
          <div class="card">
            <div class="field">
              <label>اكتب أو الصق النص هنا</label>
              <textarea class="tbx-textarea" data-f="txt" rows="6" placeholder="اكتب أي نص عربي أو إنجليزي ليتم تحليله فوراً..."></textarea>
            </div>

            <div class="tbx-stat-grid">
              <div class="tbx-stat-box"><small>الكلمات</small><strong data-out="words">0</strong></div>
              <div class="tbx-stat-box"><small>الأحرف (مع المسافات)</small><strong data-out="chars">0</strong></div>
              <div class="tbx-stat-box"><small>الأحرف (بدون مسافات)</small><strong data-out="noSpace">0</strong></div>
              <div class="tbx-stat-box"><small>الجمل</small><strong data-out="sentences">0</strong></div>
              <div class="tbx-stat-box"><small>الأسطر / الفقرات</small><strong data-out="lines">0</strong></div>
              <div class="tbx-stat-box"><small>وقت القراءة التقريبي</small><strong data-out="readTime">0 ثانية</strong></div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="trim">✨ إزالة المسافات الزائدة</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="copy">📋 نسخ النص</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="clear">مسح</button>
            </div>
          </div>
        `,
        init(root, h) {
          const area = h.q('[data-f="txt"]');

          function analyze() {
            const text = area.value;
            const trimmed = text.trim();
            const words = trimmed ? trimmed.split(/\s+/).length : 0;
            const chars = text.length;
            const noSpace = text.replace(/\s/g, "").length;
            const sentences = trimmed ? trimmed.split(/[.!؟?]+/).filter((s) => s.trim()).length : 0;
            const lines = trimmed ? trimmed.split(/\n+/).filter((l) => l.trim()).length : 0;
            const readSecs = Math.ceil((words / 200) * 60);

            h.q('[data-out="words"]').textContent = h.fmt(words, 0);
            h.q('[data-out="chars"]').textContent = h.fmt(chars, 0);
            h.q('[data-out="noSpace"]').textContent = h.fmt(noSpace, 0);
            h.q('[data-out="sentences"]').textContent = h.fmt(sentences, 0);
            h.q('[data-out="lines"]').textContent = h.fmt(lines, 0);
            h.q('[data-out="readTime"]').textContent =
              readSecs >= 60 ? `${Math.floor(readSecs / 60)} د و ${readSecs % 60} ث` : `${readSecs} ثانية`;
          }

          area.addEventListener("input", analyze);
          h.q('[data-act="trim"]').addEventListener("click", () => {
            area.value = area.value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
            analyze();
            h.toast("تم تنظيف المسافات الزائدة ✨");
          });
          h.q('[data-act="copy"]').addEventListener("click", () => h.copy(area.value));
          h.q('[data-act="clear"]').addEventListener("click", () => {
            area.value = "";
            analyze();
          });

          analyze();
        }
      },

      /* 24. محوّل الضغط والطاقة والقوة */
      {
        id: "pressure-energy",
        title: "محوّل الضغط والطاقة والقوة",
        shortTitle: "الضغط والطاقة والحصان",
        subtitle: "حوّل ضغط الإطارات (PSI/Bar)، الطاقة (جول/سعرة/kWh)، والقدرة (واط/حصان HP)",
        keywords: "ضغط اطارات سيارة psi bar باسكال طاقة جول سعرة قدرة حصان hp واط",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="press">الضغط (PSI / Bar)</button>
            <button type="button" class="sub-tab" data-st="power">القدرة (واط / حصان)</button>
            <button type="button" class="sub-tab" data-st="energy">الطاقة (جول / سعرة)</button>
          </div>

          <div class="card converter-list" data-sp="press" data-clist="press"></div>
          <div class="card converter-list" data-sp="power" data-clist="power" hidden></div>
          <div class="card converter-list" data-sp="energy" data-clist="energy" hidden></div>
        `,
        init(root, h) {
          const GROUPS = {
            press: {
              def: "psi",
              val: 32,
              units: [
                { id: "psi", label: "PSI (ضغط الإطارات)", f: 6894.757293 },
                { id: "bar", label: "بار (Bar)", f: 100000 },
                { id: "kpa", label: "كيلوباسكال (kPa)", f: 1000 },
                { id: "pa", label: "باسكال (Pa)", f: 1 },
                { id: "atm", label: "ضغط جوي (atm)", f: 101325 },
                { id: "mmhg", label: "ملم زئبق (mmHg)", f: 133.322368 }
              ]
            },
            power: {
              def: "hp",
              val: 150,
              units: [
                { id: "hp", label: "حصان ميكانيكي (HP)", f: 745.699872 },
                { id: "ps", label: "حصان متري (PS)", f: 735.49875 },
                { id: "kw", label: "كيلوواط (kW)", f: 1000 },
                { id: "w", label: "واط (W)", f: 1 },
                { id: "btuh", label: "BTU / ساعة (تبريد)", f: 0.29307107 },
                { id: "ton", label: "طن تبريد (TR)", f: 3516.85284 }
              ]
            },
            energy: {
              def: "kcal",
              val: 500,
              units: [
                { id: "kcal", label: "سعرة غذائية (kcal)", f: 4184 },
                { id: "j", label: "جول (J)", f: 1 },
                { id: "kj", label: "كيلوجول (kJ)", f: 1000 },
                { id: "wh", label: "واط ساعة (Wh)", f: 3600 },
                { id: "kwh", label: "كيلوواط ساعة (kWh)", f: 3600000 },
                { id: "btu", label: "وحدة حرارية (BTU)", f: 1055.05585 }
              ]
            }
          };

          Object.entries(GROUPS).forEach(([key, cfg]) => {
            const box = h.q(`[data-clist="${key}"]`);
            const map = new Map();

            const setActive = (uid) => {
              map.forEach(({ row }, id) => row.classList.toggle("active-row", id === uid));
            };

            const sync = (srcId, raw, fmtSrc = false) => {
              const src = cfg.units.find((u) => u.id === srcId);
              const val = parseFloat(h.normalizeDigits(raw));
              if (!Number.isFinite(val)) {
                map.forEach(({ input }, id) => { if (id !== srcId) input.value = ""; });
                return;
              }
              const base = val * src.f;
              map.forEach(({ input, unit }, id) => {
                if (id === srcId && !fmtSrc) return;
                input.value = h.fmt(base / unit.f, 4);
              });
            };

            cfg.units.forEach((unit) => {
              const row = document.createElement("div");
              row.className = "conv-row";
              const input = document.createElement("input");
              input.type = "text";
              input.inputMode = "decimal";
              input.className = "conv-input";
              input.placeholder = "0";
              const pill = document.createElement("button");
              pill.type = "button";
              pill.className = "conv-unit-pill";
              pill.textContent = unit.label;

              input.addEventListener("focus", () => {
                setActive(unit.id);
                input.value = h.normalizeDigits(input.value);
                input.select();
              });
              input.addEventListener("input", () => {
                setActive(unit.id);
                sync(unit.id, input.value, false);
              });
              pill.addEventListener("click", () => {
                setActive(unit.id);
                input.focus();
              });

              row.appendChild(input);
              row.appendChild(pill);
              box.appendChild(row);
              map.set(unit.id, { row, input, unit });
            });

            setActive(cfg.def);
            sync(cfg.def, String(cfg.val), true);
          });
        }
      },

      /* 25. حاسبة نسبة العرض للارتفاع (Aspect Ratio) */
      {
        id: "aspect-ratio",
        title: "حاسبة نسبة العرض للارتفاع (Aspect Ratio)",
        shortTitle: "نسبة أبعاد الصور والفيديو",
        subtitle: "احسب أبعاد الصور والفيديو والشاشات دون تشويه أو قص",
        keywords: "ابعاد صورة فيديو شاشة aspect ratio 16:9 9:16 ريلز يوتيوب دقة",
        html: `
          <div class="card">
            <div class="chip-presets">
              <span>مقاسات شائعة:</span>
              <button type="button" class="preset-chip" data-ar="1920,1080">16:9 (يوتيوب HD)</button>
              <button type="button" class="preset-chip" data-ar="1080,1920">9:16 (ريلز/تيك توك)</button>
              <button type="button" class="preset-chip" data-ar="1080,1080">1:1 (مربع)</button>
              <button type="button" class="preset-chip" data-ar="1080,1350">4:5 (إنستغرام)</button>
              <button type="button" class="preset-chip" data-ar="3840,2160">4K UHD</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>العرض الأصلي (W1)</label>
                <input type="number" data-f="w1" inputmode="numeric" value="1920" min="1">
              </div>
              <div class="field">
                <label>الارتفاع الأصلي (H1)</label>
                <input type="number" data-f="h1" inputmode="numeric" value="1080" min="1">
              </div>
            </div>

            <div class="section-divider"><span>تغيير المقاس مع الحفاظ على نفس النسبة</span></div>
            <div class="input-grid">
              <div class="field">
                <label>العرض الجديد (W2)</label>
                <input type="number" data-f="w2" inputmode="numeric" value="1280" min="1">
              </div>
              <div class="field">
                <label>الارتفاع الجديد (H2)</label>
                <input type="number" data-f="h2" inputmode="numeric" value="720" min="1">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">النسبة المبسّطة (Aspect Ratio)</span>
              <strong class="hero-value" data-out="ratio" dir="ltr">16 : 9</strong>
              <div class="hero-sub-grid">
                <div><small>النسبة العشرية</small><b data-out="dec" dir="ltr">1.78 : 1</b></div>
                <div><small>إجمالي البكسلات (الأصلي)</small><b data-out="mp">2.07 MP</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function gcdInt(a, b) {
            a = Math.abs(Math.round(a));
            b = Math.abs(Math.round(b));
            while (b) { const t = b; b = a % b; a = t; }
            return a || 1;
          }

          function updateInfo(syncTarget = "h2") {
            const w1 = Math.max(1, h.num('[data-f="w1"]', 1));
            const h1 = Math.max(1, h.num('[data-f="h1"]', 1));
            const g = gcdInt(w1, h1);
            const rw = Math.round(w1 / g);
            const rh = Math.round(h1 / g);

            h.q('[data-out="ratio"]').textContent = `${rw} : ${rh}`;
            h.q('[data-out="dec"]').textContent = `${h.fmt(w1 / h1, 2)} : 1`;
            h.q('[data-out="mp"]').textContent = `${h.fmt((w1 * h1) / 1e6, 2)} MP`;

            if (syncTarget === "h2") {
              const w2 = Math.max(1, h.num('[data-f="w2"]', 1));
              h.q('[data-f="h2"]').value = Math.round((w2 * h1) / w1);
            } else if (syncTarget === "w2") {
              const h2 = Math.max(1, h.num('[data-f="h2"]', 1));
              h.q('[data-f="w2"]').value = Math.round((h2 * w1) / h1);
            }
          }

          h.on('[data-f="w1"], [data-f="h1"], [data-f="w2"]', "input", () => updateInfo("h2"));
          h.on('[data-f="h2"]', "input", () => updateInfo("w2"));

          h.qa("[data-ar]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [w, ht] = btn.dataset.ar.split(",");
              h.q('[data-f="w1"]').value = w;
              h.q('[data-f="h1"]').value = ht;
              updateInfo("h2");
            });
          });

          updateInfo("h2");
        }
      },

      /* 26. مولّد رمز QR فوري بدون إنترنت */
      {
        id: "qr-gen",
        title: "مولّد رمز QR فوري",
        shortTitle: "مولّد رمز QR (أوفلاين)",
        subtitle: "أنشئ رمز QR لأي رابط أو رقم هاتف أو نص واحفظه كصورة — بدون إنترنت",
        keywords: "qr باركود رمز رابط واي فاي واتساب مسح صورة",
        html: `
          <div class="card">
            <div class="field">
              <label>النص أو الرابط أو الرقم (حتى 180 بايت)</label>
              <textarea class="tbx-textarea" data-f="text" rows="3" placeholder="https://example.com أو رقم هاتف أو أي نص...">https://github.com</textarea>
            </div>

            <div class="chip-presets">
              <span>قوالب سريعة:</span>
              <button type="button" class="preset-chip" data-qrx="https://wa.me/9647700000000">💬 رابط واتساب</button>
              <button type="button" class="preset-chip" data-qrx="tel:+9647700000000">📞 رقم هاتف</button>
              <button type="button" class="preset-chip" data-qrx="WIFI:T:WPA;S:MyWiFi;P:12345678;;">📶 شبكة Wi-Fi</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>لون الرمز</label>
                <input type="color" data-f="fg" value="#0b0d14" style="height:46px;padding:4px;">
              </div>
              <div class="field">
                <label>لون الخلفية</label>
                <input type="color" data-f="bg" value="#ffffff" style="height:46px;padding:4px;">
              </div>
            </div>

            <div class="tbx-qr-box" data-wrap="qrBox">
              <canvas data-out="canvas" width="260" height="260"></canvas>
              <small style="color:#475569;margin-top:8px;font-weight:700;" data-out="meta">QR Version 2</small>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="download">⬇️ تحميل الرمز (PNG)</button>
            </div>
          </div>
        `,
        init(root, h) {
          const canvas = h.q('[data-out="canvas"]');
          const ctx = canvas.getContext("2d");

          function render() {
            const text = h.q('[data-f="text"]').value.trim() || "My Toolbox";
            const fg = h.q('[data-f="fg"]').value || "#0b0d14";
            const bg = h.q('[data-f="bg"]').value || "#ffffff";

            try {
              const { matrix, size, version } = QRGenerator.generate(text);
              const quiet = 4;
              const full = size + quiet * 2;
              const scale = Math.max(4, Math.floor(280 / full));
              const px = full * scale;

              canvas.width = px;
              canvas.height = px;
              ctx.fillStyle = bg;
              ctx.fillRect(0, 0, px, px);

              ctx.fillStyle = fg;
              for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                  if (matrix[r][c]) {
                    ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                  }
                }
              }

              h.q('[data-wrap="qrBox"]').style.background = bg;
              h.q('[data-out="meta"]').textContent = `QR جاهز للمسح • الإصدار ${version} (${size}×${size})`;
            } catch (err) {
              h.q('[data-out="meta"]').textContent = err.message || "تعذر توليد الرمز";
            }
          }

          h.on('[data-f="text"], [data-f="fg"], [data-f="bg"]', "input change", render);
          h.qa("[data-qrx]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="text"]').value = btn.dataset.qrx;
              render();
            });
          });

          h.q('[data-act="download"]').addEventListener("click", () => {
            const link = document.createElement("a");
            link.download = "my-toolbox-qr.png";
            link.href = canvas.toDataURL("image/png");
            link.click();
            h.toast("تم حفظ صورة QR بنجاح 📸");
          });

          render();
        }
      }
    ]
  });
})();