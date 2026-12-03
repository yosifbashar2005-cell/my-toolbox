/* =========================================================
   🎲 قسم الأدوات التفاعلية، الألعاب، والقرارات (6 أدوات) — tools-fun.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  function cryptoRandInt(min, max) {
    const range = max - min + 1;
    if (range <= 1) return min;
    if (window.crypto && crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      const limit = Math.floor(0xffffffff / range) * range;
      let val;
      do {
        crypto.getRandomValues(arr);
        val = arr[0];
      } while (val >= limit);
      return min + (val % range);
    }
    return min + Math.floor(Math.random() * range);
  }

  function shuffleArray(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = cryptoRandInt(0, i);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  ToolboxEngine.registerGroup({
    id: "fun-interactive",
    name: "الألعاب والقرارات والأدوات اليومية",
    icon: "🎲",
    tools: [
      /* 45. لوحة نقاط للألعاب (Scoreboard) */
      {
        id: "scoreboard",
        title: "لوحة نقاط للألعاب (Scoreboard)",
        shortTitle: "لوحة نقاط الألعاب",
        subtitle: "احسب نقاط اللاعبين في ألعاب الورق والطاولة مع تمييز المتصدر وحفظ النتيجة تلقائياً",
        keywords: "نقاط لوحة العاب دومينو اونو طاولة لاعبين scoreboard سكور عداد فوز",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>إضافة لاعب جديد</label>
                <input type="text" data-f="newPlayer" placeholder="اسم اللاعب (مثلاً: يوسف)">
              </div>
              <div class="field">
                <label>قيمة القفزة السريعة (زر ±)</label>
                <select data-f="stepVal">
                  <option value="5" selected>±5 نقاط</option>
                  <option value="10">±10 نقاط</option>
                  <option value="25">±25 نقطة</option>
                  <option value="50">±50 نقطة</option>
                  <option value="100">±100 نقطة</option>
                </select>
              </div>
            </div>

            <div class="tbx-actions" style="margin-top:4px;">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="add">＋ إضافة لاعب</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="sort">🏆 ترتيب حسب النقاط</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="zeroAll">↺ تصفير النقاط</button>
            </div>

            <div class="tbx-score-grid" data-out="grid"></div>

            <div class="hero-result-box" style="margin-top:16px;">
              <span class="hero-label">ملخص الجولة الحالية</span>
              <strong class="hero-value hero-sm" data-out="leader">التعادل سيد الموقف</strong>
              <div class="hero-sub-grid">
                <div><small>عدد اللاعبين</small><b data-out="pCount">2</b></div>
                <div><small>مجموع النقاط الكلي</small><b data-out="sumScore">0</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const defaultPlayers = [
            { id: 1, name: "اللاعب 1", score: 0 },
            { id: 2, name: "اللاعب 2", score: 0 }
          ];
          let players = h.store.get("scoreboard", defaultPlayers);
          if (!Array.isArray(players) || !players.length) players = defaultPlayers;

          const gridEl = h.q('[data-out="grid"]');
          const stepSel = h.q('[data-f="stepVal"]');

          function save() {
            h.store.set("scoreboard", players);
          }

          function render() {
            const step = Number(stepSel.value) || 5;
            const scores = players.map((p) => p.score);
            const maxScore = scores.length ? Math.max(...scores) : 0;
            const leaders = players.filter((p) => p.score === maxScore && maxScore > 0);
            const sum = scores.reduce((a, b) => a + b, 0);

            gridEl.innerHTML = players
              .map((p) => {
                const isLeader = p.score === maxScore && maxScore > 0;
                return `
                  <div class="tbx-score-card ${isLeader ? "is-leader" : ""}" data-pid="${p.id}">
                    <div class="tbx-score-name">
                      <span>${isLeader ? "👑 " : ""}${h.escape(p.name)}</span>
                      <button type="button" class="tbx-del-btn" style="width:28px;height:28px;font-size:12px;" data-del="${p.id}" title="حذف اللاعب">✕</button>
                    </div>
                    <div class="tbx-score-val">${h.fmt(p.score, 0)}</div>
                    <div class="tbx-score-btns" dir="ltr">
                      <button type="button" data-delta="-${step}">−${step}</button>
                      <button type="button" data-delta="-1">−1</button>
                      <button type="button" data-delta="1">+1</button>
                      <button type="button" data-delta="${step}">+${step}</button>
                    </div>
                  </div>`;
              })
              .join("");

            h.q('[data-out="pCount"]').textContent = `${players.length} لاعب`;
            h.q('[data-out="sumScore"]').textContent = h.fmt(sum, 0);

            if (!leaders.length) {
              h.q('[data-out="leader"]').textContent = "لم تسجَّل نقاط موجبة بعد";
            } else if (leaders.length === 1) {
              h.q('[data-out="leader"]').textContent = `🏆 المتصدر: ${leaders[0].name} (${h.fmt(maxScore, 0)} نقطة)`;
            } else {
              h.q('[data-out="leader"]').textContent = `🤝 تعادل في الصدارة (${h.fmt(maxScore, 0)}): ${leaders.map((l) => l.name).join(" و ")}`;
            }
          }

          function addPlayer() {
            const inp = h.q('[data-f="newPlayer"]');
            const name = inp.value.trim() || `اللاعب ${players.length + 1}`;
            players.push({ id: Date.now() + Math.random(), name, score: 0 });
            inp.value = "";
            save();
            render();
          }

          h.q('[data-act="add"]').addEventListener("click", addPlayer);
          h.q('[data-f="newPlayer"]').addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addPlayer();
            }
          });

          h.q('[data-act="sort"]').addEventListener("click", () => {
            players.sort((a, b) => b.score - a.score);
            save();
            render();
            h.toast("تم ترتيب اللاعبين من الأعلى نقاطاً 🏆");
          });

          h.q('[data-act="zeroAll"]').addEventListener("click", () => {
            players.forEach((p) => (p.score = 0));
            save();
            render();
            h.toast("تم تصفير نقاط الجميع");
          });

          stepSel.addEventListener("change", render);

          gridEl.addEventListener("click", (e) => {
            const del = e.target.closest("[data-del]");
            if (del) {
              if (players.length <= 1) {
                h.toast("يجب بقاء لاعب واحد على الأقل");
                return;
              }
              const id = Number(del.dataset.del);
              players = players.filter((p) => p.id !== id);
              save();
              render();
              return;
            }

            const btn = e.target.closest("[data-delta]");
            if (btn) {
              const card = btn.closest("[data-pid]");
              const id = Number(card.dataset.pid);
              const player = players.find((p) => p.id === id);
              if (!player) return;
              player.score += Number(btn.dataset.delta);
              if (navigator.vibrate) try { navigator.vibrate(8); } catch {}
              save();
              render();
            }
          });

          render();
        }
      },

      /* 46. رمي النرد (الزار) والعملة المعدنية */
      {
        id: "dice-coin",
        title: "رمي النرد (الزار) والعملة المعدنية",
        shortTitle: "النرد (الزار) والعملة",
        subtitle: "ارمِ حتى 6 نردات بأي عدد أوجه (D4 حتى D100) أو اقلب عملة معدنية بحركة تفاعلية",
        keywords: "نرد زار عملة طره كتبه حظ العاب طاولة dice coin d6 d20 عشوائي",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="dice">🎲 رمي النرد (الزار)</button>
            <button type="button" class="sub-tab" data-st="coin">🪙 قلب العملة (طره / كتبه)</button>
          </div>

          <div class="card" data-sp="dice">
            <div class="input-grid">
              <div class="field">
                <label>عدد النردات (1 – 6)</label>
                <select data-f="diceCount">
                  <option value="1">1 نرد</option>
                  <option value="2" selected>2 نرد (طاولة/مونوبولي)</option>
                  <option value="3">3 نردات</option>
                  <option value="4">4 نردات</option>
                  <option value="5">5 نردات (دايس ثرون)</option>
                  <option value="6">6 نردات</option>
                </select>
              </div>
              <div class="field">
                <label>نوع النرد (عدد الأوجه)</label>
                <select data-f="diceSides">
                  <option value="4">D4 (4 أوجه)</option>
                  <option value="6" selected>D6 (6 أوجه — قياسي)</option>
                  <option value="8">D8 (8 أوجه)</option>
                  <option value="10">D10 (10 أوجه)</option>
                  <option value="12">D12 (12 وجهاً)</option>
                  <option value="20">D20 (20 وجهاً)</option>
                  <option value="100">D100 (مئوي)</option>
                </select>
              </div>
            </div>

            <div class="tbx-dice-stage" data-out="stage"></div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="roll">🎲 ارمِ النرد الآن</button>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">مجموع النردات</span>
              <strong class="hero-value" data-out="sum">—</strong>
              <p class="hero-note" data-out="history">اضغط الزر لرمي النرد</p>
            </div>
          </div>

          <div class="card" data-sp="coin" hidden>
            <div class="tbx-coin" data-out="coinEl">طُرّه</div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="flip">🪙 اقلب العملة</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="resetCoin">تصفير الإحصاء</button>
            </div>

            <div class="tbx-stat-grid">
              <div class="tbx-stat-box"><small>طُرّه (وجه)</small><strong data-out="heads">0</strong></div>
              <div class="tbx-stat-box"><small>كِتبه (ظهر)</small><strong data-out="tails">0</strong></div>
              <div class="tbx-stat-box"><small>إجمالي الرميات</small><strong data-out="flips">0</strong></div>
            </div>
          </div>
        `,
        init(root, h) {
          const stageEl = h.q('[data-out="stage"]');
          let rollHist = [];
          let coinStats = { h: 0, t: 0 };
          const faces6 = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

          function rollDice(silent = false) {
            const count = Number(h.q('[data-f="diceCount"]').value) || 2;
            const sides = Number(h.q('[data-f="diceSides"]').value) || 6;
            const vals = [];
            for (let i = 0; i < count; i++) {
              vals.push(cryptoRandInt(1, sides));
            }
            const sum = vals.reduce((a, b) => a + b, 0);

            stageEl.innerHTML = vals
              .map((v) => {
                const label = sides === 6 ? `${faces6[v]}` : `${v}`;
                const fs = sides === 6 ? "font-size:40px;" : "";
                return `<div class="tbx-die rolling" style="${fs}" title="${v}">${label}</div>`;
              })
              .join("");

            setTimeout(() => {
              stageEl.querySelectorAll(".tbx-die").forEach((d) => d.classList.remove("rolling"));
            }, 360);

            const isDouble = count === 2 && vals[0] === vals[1];
            h.q('[data-out="sum"]').textContent = `${sum}${isDouble ? " (دبل! 🔥)" : ""}`;

            if (!silent) {
              h.beep(520, 70, "triangle");
              if (navigator.vibrate) try { navigator.vibrate(15); } catch {}
              rollHist.unshift(`[${vals.join(" + ")} = ${sum}]`);
              rollHist = rollHist.slice(0, 6);
              h.q('[data-out="history"]').textContent = `آخر الرميات: ${rollHist.join("  •  ")}`;
            }
          }

          h.q('[data-act="roll"]').addEventListener("click", () => rollDice(false));
          h.on('[data-f="diceCount"], [data-f="diceSides"]', "change", () => rollDice(true));

          // العملة
          const coinEl = h.q('[data-out="coinEl"]');
          function updateCoinStats() {
            h.q('[data-out="heads"]').textContent = String(coinStats.h);
            h.q('[data-out="tails"]').textContent = String(coinStats.t);
            h.q('[data-out="flips"]').textContent = String(coinStats.h + coinStats.t);
          }

          h.q('[data-act="flip"]').addEventListener("click", () => {
            coinEl.classList.remove("flipping");
            void coinEl.offsetWidth;
            coinEl.classList.add("flipping");
            h.beep(760, 90, "sine");

            const isHeads = cryptoRandInt(0, 1) === 0;
            setTimeout(() => {
              coinEl.textContent = isHeads ? "طُرّه 👑" : "كِتبه 🪙";
              if (isHeads) coinStats.h++;
              else coinStats.t++;
              updateCoinStats();
              if (navigator.vibrate) try { navigator.vibrate(18); } catch {}
            }, 300);
          });

          h.q('[data-act="resetCoin"]').addEventListener("click", () => {
            coinStats = { h: 0, t: 0 };
            updateCoinStats();
            h.toast("تم تصفير عدّاد العملة");
          });

          rollDice(true);
        }
      },

      /* 47. عجلة الحظ / القرعة العشوائية */
      {
        id: "spin-wheel",
        title: "عجلة الحظ والقرعة العشوائية",
        shortTitle: "عجلة الحظ والقرعة",
        subtitle: "أضف أسماء أو خيارات ودع العجلة تحسم القرار أو القرعة بحركة سلسة",
        keywords: "عجلة حظ قرعة عشوائي اختيار قرار اسماء تدوير wheel spin",
        html: `
          <div class="card">
            <div class="tbx-wheel-wrap">
              <div class="tbx-wheel-pointer"></div>
              <canvas class="tbx-wheel-canvas" data-out="canvas" width="320" height="320"></canvas>
            </div>

            <div class="hero-result-box" style="margin-top:4px;margin-bottom:14px;">
              <span class="hero-label">النتيجة المختارة</span>
              <strong class="hero-value hero-sm" data-out="winner">اضغط «دوّر العجلة» للبدء!</strong>
            </div>

            <div class="tbx-actions" style="margin-bottom:12px;">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="spin">🎡 دوّر العجلة!</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="shuffle">🔀 خلط</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="removeWin" disabled>حذف الفائز</button>
            </div>

            <div class="field">
              <label>خيارات العجلة (كل خيار في سطر جديد)</label>
              <textarea class="tbx-textarea" data-f="items" rows="5">بيتزا 🍕
برغر 🍔
شاورما 🌯
مشاوي 🍢
فلافل 🧆
دجاج مشوي 🍗</textarea>
            </div>

            <div class="chip-presets">
              <span>قوالب جاهزة:</span>
              <button type="button" class="preset-chip" data-preset="food">🍽️ ماذا نأكل؟</button>
              <button type="button" class="preset-chip" data-preset="yesno">✅ نعم / لا</button>
              <button type="button" class="preset-chip" data-preset="nums">🔢 أرقام 1–10</button>
            </div>
          </div>
        `,
        init(root, h) {
          const canvas = h.q('[data-out="canvas"]');
          const ctx = canvas.getContext("2d");
          const area = h.q('[data-f="items"]');
          const winEl = h.q('[data-out="winner"]');
          const spinBtn = h.q('[data-act="spin"]');
          const rmBtn = h.q('[data-act="removeWin"]');

          const COLORS = [
            "#4f67ff", "#22b573", "#f59e0b", "#ef4444",
            "#8b5cf6", "#06b6d4", "#ec4899", "#10b981",
            "#f97316", "#6366f1", "#14b8a6", "#e11d48"
          ];

          let angle = 0; // بالراديان
          let spinning = false;
          let lastWinner = null;

          function getItems() {
            return area.value
              .split(/\n+/)
              .map((s) => s.trim())
              .filter(Boolean);
          }

          function drawWheel() {
            const items = getItems();
            const w = canvas.width;
            const ht = canvas.height;
            const cx = w / 2;
            const cy = ht / 2;
            const r = cx - 8;

            ctx.clearRect(0, 0, w, ht);

            if (!items.length) {
              ctx.fillStyle = "#1b1f2f";
              ctx.beginPath();
              ctx.arc(cx, cy, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#8b95b2";
              ctx.font = "bold 16px sans-serif";
              ctx.textAlign = "center";
              ctx.fillText("أضف خيارين على الأقل", cx, cy);
              return;
            }

            const arc = (Math.PI * 2) / items.length;

            items.forEach((label, i) => {
              const start = angle + i * arc;
              const end = start + arc;

              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.arc(cx, cy, r, start, end);
              ctx.closePath();
              ctx.fillStyle = COLORS[i % COLORS.length];
              ctx.fill();
              ctx.strokeStyle = "rgba(11, 13, 20, 0.45)";
              ctx.lineWidth = 2;
              ctx.stroke();

              // النص داخل القطاع
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(start + arc / 2);
              ctx.textAlign = "right";
              ctx.fillStyle = "#ffffff";
              const fontSize = items.length > 12 ? 11 : items.length > 8 ? 13 : 15;
              ctx.font = `bold ${fontSize}px "IBM Plex Sans Arabic", sans-serif`;
              const shortTxt = label.length > 14 ? label.slice(0, 13) + "…" : label;
              ctx.fillText(shortTxt, r - 14, fontSize / 3);
              ctx.restore();
            });

            // الدائرة المركزية
            ctx.beginPath();
            ctx.arc(cx, cy, 22, 0, Math.PI * 2);
            ctx.fillStyle = "#0b0d14";
            ctx.fill();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          function spin() {
            const items = getItems();
            if (items.length < 2) {
              h.toast("أدخل خيارين على الأقل لتدوير العجلة");
              return;
            }
            if (spinning) return;

            spinning = true;
            spinBtn.disabled = true;
            rmBtn.disabled = true;
            winEl.textContent = "جاري التدوير...";

            const startAngle = angle;
            const extraSpins = (5 + Math.random() * 4) * Math.PI * 2;
            const targetAngle = startAngle + extraSpins;
            const duration = 3800;
            const startTime = performance.now();
            const arc = (Math.PI * 2) / items.length;
            let lastSector = -1;

            function frame(now) {
              const t = Math.min(1, (now - startTime) / duration);
              // Cubic ease-out
              const ease = 1 - Math.pow(1 - t, 3);
              angle = startAngle + (targetAngle - startAngle) * ease;
              drawWheel();

              // المؤشر عند أعلى العجلة (-PI/2)
              const pointerAngle = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
              const idx = Math.floor(pointerAngle / arc) % items.length;
              if (idx !== lastSector) {
                lastSector = idx;
                h.beep(640 + (idx % 4) * 55, 25, "triangle");
              }

              if (t < 1) {
                requestAnimationFrame(frame);
              } else {
                angle = angle % (Math.PI * 2);
                spinning = false;
                spinBtn.disabled = false;
                lastWinner = items[idx];
                rmBtn.disabled = false;
                winEl.textContent = `🎉 ${lastWinner}`;
                h.playAlertPattern();
              }
            }

            requestAnimationFrame(frame);
          }

          area.addEventListener("input", drawWheel);
          spinBtn.addEventListener("click", spin);

          h.q('[data-act="shuffle"]').addEventListener("click", () => {
            const list = shuffleArray(getItems());
            area.value = list.join("\n");
            drawWheel();
          });

          rmBtn.addEventListener("click", () => {
            if (!lastWinner) return;
            const items = getItems();
            const pos = items.indexOf(lastWinner);
            if (pos !== -1) {
              items.splice(pos, 1);
              area.value = items.join("\n");
              lastWinner = null;
              rmBtn.disabled = true;
              drawWheel();
              h.toast("تم حذف الفائز من العجلة");
            }
          });

          const presets = {
            food: "بيتزا 🍕\nبرغر 🍔\nشاورما 🌯\nمشاوي 🍢\nفلافل 🧆\nدجاج مشوي 🍗",
            yesno: "نعم ✅\nلا ❌\nنعم بالتأكيد 🔥\nلا تؤجلها ❌\nأعد المحاولة 🔄\nفكّر مجدداً 🤔",
            nums: "1\n2\n3\n4\n5\n6\n7\n8\n9\n10"
          };

          h.qa("[data-preset]").forEach((btn) => {
            btn.addEventListener("click", () => {
              area.value = presets[btn.dataset.preset] || "";
              drawWheel();
            });
          });

          drawWheel();
        }
      },

      /* 48. مولّد الأرقام العشوائية وتقسيم الفرق */
      {
        id: "random-teams",
        title: "مولّد الأرقام العشوائية وتقسيم الفرق",
        shortTitle: "أرقام عشوائية وتقسيم فرق",
        subtitle: "ولّد أرقاماً عشوائية ضمن نطاق، أو قسّم قائمة أسماء عشوائياً إلى فرق متكافئة",
        keywords: "عشوائي ارقام قرعة تقسيم فرق كرة قدم العاب اسماء random teams",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="nums">🔢 أرقام عشوائية</button>
            <button type="button" class="sub-tab" data-st="teams">👥 تقسيم الفرق عشوائياً</button>
          </div>

          <div class="card" data-sp="nums">
            <div class="input-grid three-cols">
              <div class="field">
                <label>من (الحد الأدنى)</label>
                <input type="number" data-f="min" inputmode="numeric" value="1">
              </div>
              <div class="field">
                <label>إلى (الحد الأقصى)</label>
                <input type="number" data-f="max" inputmode="numeric" value="100">
              </div>
              <div class="field">
                <label>كم رقماً؟</label>
                <input type="number" data-f="cnt" inputmode="numeric" value="5" min="1" max="100">
              </div>
            </div>

            <div class="tbx-check-grid">
              <label class="tbx-check-pill"><input type="checkbox" data-f="unique" checked> بدون تكرار</label>
              <label class="tbx-check-pill"><input type="checkbox" data-f="sort"> ترتيب تصاعدي</label>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="genNum">🎲 توليد الأرقام</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="copyNum">📋 نسخ</button>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الأرقام العشوائية الناتجة</span>
              <strong class="hero-value hero-sm" data-out="numOut" dir="ltr">—</strong>
            </div>
          </div>

          <div class="card" data-sp="teams" hidden>
            <div class="field">
              <label>قائمة الأسماء (اسم في كل سطر)</label>
              <textarea class="tbx-textarea" data-f="names" rows="5">أحمد
علي
يوسف
حسين
مصطفى
عمر
زيد
كرار</textarea>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>عدد الفرق المطلوبة</label>
                <input type="number" data-f="teamCount" inputmode="numeric" value="2" min="2" max="20">
              </div>
              <div class="field" style="display:flex;align-items:flex-end;">
                <button type="button" class="tbx-btn tbx-btn-primary" data-act="genTeams" style="width:100%;">🔀 توزيع الفرق</button>
              </div>
            </div>

            <div class="tbx-kv-list" data-out="teamsOut"></div>
            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="copyTeams">📋 نسخ التشكيلة</button>
            </div>
          </div>
        `,
        init(root, h) {
          function genNums() {
            let min = Math.floor(h.num('[data-f="min"]', 1));
            let max = Math.floor(h.num('[data-f="max"]', 100));
            if (min > max) [min, max] = [max, min];
            const cnt = Math.max(1, Math.min(100, Math.floor(h.num('[data-f="cnt"]', 1))));
            const unique = h.q('[data-f="unique"]').checked;
            const sort = h.q('[data-f="sort"]').checked;

            const span = max - min + 1;
            if (unique && cnt > span) {
              h.q('[data-out="numOut"]').textContent = `النطاق يحتوي ${span} رقماً فقط (قلّل العدد أو اسمح بالتكرار)`;
              return;
            }

            let res = [];
            if (unique) {
              const picked = new Set();
              while (picked.size < cnt) {
                picked.add(cryptoRandInt(min, max));
              }
              res = [...picked];
            } else {
              for (let i = 0; i < cnt; i++) res.push(cryptoRandInt(min, max));
            }

            if (sort) res.sort((a, b) => a - b);
            h.q('[data-out="numOut"]').textContent = res.join("  •  ");
          }

          let lastTeamsText = "";
          function genTeams() {
            const names = h.q('[data-f="names"]').value
              .split(/\n+/)
              .map((s) => s.trim())
              .filter(Boolean);
            const tCount = Math.max(2, Math.min(20, Math.floor(h.num('[data-f="teamCount"]', 2))));

            if (names.length < 2) {
              h.q('[data-out="teamsOut"]').innerHTML = `<div class="tbx-empty">أدخل اسمين على الأقل لتقسيم الفرق</div>`;
              return;
            }

            const actualTeams = Math.min(tCount, names.length);
            const shuffled = shuffleArray(names);
            const teams = Array.from({ length: actualTeams }, () => []);
            shuffled.forEach((name, idx) => teams[idx % actualTeams].push(name));

            const outEl = h.q('[data-out="teamsOut"]');
            outEl.innerHTML = teams
              .map(
                (members, i) => `
                <div class="tbx-output-box" style="margin-top:0;">
                  <label>الفريق ${i + 1} (${members.length} لاعبين)</label>
                  <div class="tbx-output-text">${members.map((m) => h.escape(m)).join("  •  ")}</div>
                </div>`
              )
              .join("");

            lastTeamsText = teams.map((m, i) => `الفريق ${i + 1}: ${m.join("، ")}`).join("\n");
          }

          h.q('[data-act="genNum"]').addEventListener("click", genNums);
          h.q('[data-act="copyNum"]').addEventListener("click", () => h.copy(h.q('[data-out="numOut"]').textContent));
          h.q('[data-act="genTeams"]').addEventListener("click", genTeams);
          h.q('[data-act="copyTeams"]').addEventListener("click", () => {
            if (lastTeamsText) h.copy(lastTeamsText);
          });

          genNums();
          genTeams();
        }
      },

      /* 49. العدّاد الرقمي / عدّاد التسبيح (Tally Counter) */
      {
        id: "tally-counter",
        title: "العدّاد الرقمي وعدّاد التسبيح",
        shortTitle: "العدّاد الرقمي / التسبيح",
        subtitle: "عدّادات متعددة بلمسة واحدة للتسبيح أو الجرد أو التمارين مع تحديد الهدف وحفظ القيم",
        keywords: "عداد تسبيح مسبحة ذكر سبحان الله جرد تكرار tally counter",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>اختر العدّاد الحالي</label>
                <select data-f="sel"></select>
              </div>
              <div class="field">
                <label>الهدف (0 = بدون هدف)</label>
                <input type="number" data-f="goal" inputmode="numeric" value="33" min="0">
              </div>
            </div>

            <div class="chip-presets">
              <span>أهداف سريعة:</span>
              <button type="button" class="preset-chip" data-g="33">33</button>
              <button type="button" class="preset-chip" data-g="99">99</button>
              <button type="button" class="preset-chip" data-g="100">100</button>
              <button type="button" class="preset-chip" data-g="1000">1,000</button>
              <button type="button" class="preset-chip" data-g="0">مفتوح</button>
            </div>

            <button type="button" class="tbx-tally-big-btn" data-act="inc">
              <span data-out="val">0</span>
              <small>اضغط للعدّ +1</small>
            </button>

            <div class="tbx-meter-track">
              <div class="tbx-meter-fill" data-out="bar" style="width:0%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:10px;">
              <span data-out="nameLbl">—</span>
              <span data-out="goalLbl">—</span>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="dec">−1 تراجع</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="reset">↺ تصفير هذا العدّاد</button>
            </div>

            <div class="section-divider"><span>إضافة عدّاد جديد خاص بك</span></div>
            <div class="input-grid">
              <div class="field">
                <input type="text" data-f="newName" placeholder="اسم العدّاد (مثلاً: استغفار أو جرد صنف)">
              </div>
              <div class="field" style="display:flex;gap:6px;">
                <button type="button" class="tbx-btn tbx-btn-primary tbx-btn-sm" data-act="add" style="flex:1;">＋ إضافة</button>
                <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="del">حذف الحالي</button>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const defaults = [
            { id: 1, name: "سبحان الله", val: 0, goal: 33 },
            { id: 2, name: "الحمد لله", val: 0, goal: 33 },
            { id: 3, name: "الله أكبر", val: 0, goal: 33 },
            { id: 4, name: "أستغفر الله", val: 0, goal: 100 },
            { id: 5, name: "عدّاد عام / جرد", val: 0, goal: 0 }
          ];

          let counters = h.store.get("tallies", defaults);
          if (!Array.isArray(counters) || !counters.length) counters = defaults;
          let activeId = counters[0].id;

          const sel = h.q('[data-f="sel"]');
          const goalInp = h.q('[data-f="goal"]');

          function save() {
            h.store.set("tallies", counters);
          }

          function current() {
            return counters.find((c) => c.id === activeId) || counters[0];
          }

          function renderSelect() {
            sel.innerHTML = counters
              .map((c) => `<option value="${c.id}">${h.escape(c.name)} (${c.val})</option>`)
              .join("");
            sel.value = String(current().id);
          }

          function renderDisplay() {
            const c = current();
            activeId = c.id;
            h.q('[data-out="val"]').textContent = h.fmt(c.val, 0);
            h.q('[data-out="nameLbl"]').textContent = c.name;
            goalInp.value = c.goal;

            const bar = h.q('[data-out="bar"]');
            if (c.goal > 0) {
              const pct = Math.min(100, (c.val / c.goal) * 100);
              bar.style.width = `${pct}%`;
              bar.style.background = c.val >= c.goal ? "var(--green)" : "var(--accent)";
              h.q('[data-out="goalLbl"]').textContent =
                c.val >= c.goal ? `✅ اكتمل الهدف (${c.val} / ${c.goal})` : `${c.val} من ${c.goal} (${h.fmt(pct, 0)}%)`;
            } else {
              bar.style.width = "0%";
              h.q('[data-out="goalLbl"]').textContent = "عدّ مفتوح";
            }

            // تحديث الرقم داخل القائمة المنسدلة دون إعادة بنائها
            const opt = sel.querySelector(`option[value="${c.id}"]`);
            if (opt) opt.textContent = `${c.name} (${c.val})`;
          }

          h.q('[data-act="inc"]').addEventListener("click", () => {
            const c = current();
            c.val += 1;
            if (navigator.vibrate) try { navigator.vibrate(10); } catch {}
            if (c.goal > 0 && c.val === c.goal) {
              h.playAlertPattern();
              h.toast(`✅ أتممت الهدف (${c.goal}) في «${c.name}»!`);
            }
            save();
            renderDisplay();
          });

          h.q('[data-act="dec"]').addEventListener("click", () => {
            const c = current();
            c.val = Math.max(0, c.val - 1);
            save();
            renderDisplay();
          });

          h.q('[data-act="reset"]').addEventListener("click", () => {
            const c = current();
            c.val = 0;
            save();
            renderDisplay();
            h.toast("تم تصفير العدّاد");
          });

          sel.addEventListener("change", () => {
            activeId = Number(sel.value);
            renderDisplay();
          });

          goalInp.addEventListener("input", () => {
            const c = current();
            c.goal = Math.max(0, Math.floor(h.num(goalInp, 0)));
            save();
            renderDisplay();
          });

          h.qa("[data-g]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const c = current();
              c.goal = Number(btn.dataset.g);
              save();
              renderDisplay();
            });
          });

          h.q('[data-act="add"]').addEventListener("click", () => {
            const inp = h.q('[data-f="newName"]');
            const name = inp.value.trim();
            if (!name) {
              h.toast("اكتب اسماً للعدّاد أولاً");
              return;
            }
            const item = { id: Date.now(), name, val: 0, goal: 0 };
            counters.push(item);
            activeId = item.id;
            inp.value = "";
            save();
            renderSelect();
            renderDisplay();
            h.toast("تمت إضافة العدّاد ✅");
          });

          h.q('[data-act="del"]').addEventListener("click", () => {
            if (counters.length <= 1) {
              h.toast("يجب بقاء عدّاد واحد على الأقل");
              return;
            }
            counters = counters.filter((c) => c.id !== activeId);
            activeId = counters[0].id;
            save();
            renderSelect();
            renderDisplay();
            h.toast("تم حذف العدّاد");
          });

          renderSelect();
          renderDisplay();
        }
      },

      /* 50. مفكرة سريعة وقائمة مهام مصغرة */
      {
        id: "quick-notes",
        title: "مفكرة سريعة وقائمة مهام",
        shortTitle: "مفكرة وقائمة مهام سريعة",
        subtitle: "سجّل قائمة تسوقك أو مهام يومك أو ملاحظاتك السريعة — محفوظة تلقائياً على جهازك",
        keywords: "مفكرة ملاحظات قائمة مهام تسوق مسواك نوت تذكير todo notes",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="todo">☑️ قائمة مهام / تسوق</button>
            <button type="button" class="sub-tab" data-st="note">📝 مفكرة نصية سريعة</button>
          </div>

          <div class="card" data-sp="todo">
            <div class="input-grid">
              <div class="field">
                <input type="text" data-f="todoIn" placeholder="أضف مهمة أو غرضاً للتسوق...">
              </div>
              <div class="field" style="display:flex;gap:6px;">
                <button type="button" class="tbx-btn tbx-btn-primary" data-act="addTodo" style="flex:1;">＋ إضافة</button>
              </div>
            </div>

            <div class="tbx-kv-list" data-out="todoList"></div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="copyTodo">📋 نسخ القائمة</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="clearDone">حذف المنجز</button>
            </div>
          </div>

          <div class="card" data-sp="note" hidden>
            <div class="field">
              <label>ملاحظاتك الحرة (تُحفظ تلقائياً مع كل حرف تكتبه)</label>
              <textarea class="tbx-textarea" data-f="noteArea" rows="9" placeholder="اكتب أرقاماً، ملاحظات عمل، عناوين، أو أفكاراً سريعة هنا..."></textarea>
            </div>

            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);margin-top:6px;">
              <span data-out="noteStats">0 حرف • 0 كلمة</span>
              <span data-out="noteSaved">محفوظ محلياً ✅</span>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary tbx-btn-sm" data-act="copyNote">📋 نسخ الملاحظة</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="clearNote">🗑️ مسح المفكرة</button>
            </div>
          </div>
        `,
        init(root, h) {
          let todos = h.store.get("quickTodos", []);
          if (!Array.isArray(todos)) todos = [];
          const todoList = h.q('[data-out="todoList"]');
          const todoIn = h.q('[data-f="todoIn"]');

          function saveTodos() {
            h.store.set("quickTodos", todos);
          }

          function renderTodos() {
            if (!todos.length) {
              todoList.innerHTML = `<div class="tbx-empty">القائمة فارغة — أضف أول مهمة أو غرض في الأعلى</div>`;
              return;
            }
            todoList.innerHTML = todos
              .map(
                (t) => `
                <div class="tbx-todo-item ${t.done ? "is-done" : ""}" data-tid="${t.id}">
                  <input type="checkbox" ${t.done ? "checked" : ""} data-chk="${t.id}">
                  <span class="tbx-todo-text">${h.escape(t.text)}</span>
                  <button type="button" class="tbx-del-btn" data-del="${t.id}" title="حذف">✕</button>
                </div>`
              )
              .join("");
          }

          function addTodo() {
            const text = todoIn.value.trim();
            if (!text) return;
            todos.unshift({ id: Date.now() + Math.random(), text, done: false });
            todoIn.value = "";
            saveTodos();
            renderTodos();
          }

          h.q('[data-act="addTodo"]').addEventListener("click", addTodo);
          todoIn.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTodo();
            }
          });

          todoList.addEventListener("change", (e) => {
            const chk = e.target.closest("[data-chk]");
            if (!chk) return;
            const id = Number(chk.dataset.chk);
            const item = todos.find((t) => t.id === id);
            if (item) {
              item.done = chk.checked;
              saveTodos();
              renderTodos();
            }
          });

          todoList.addEventListener("click", (e) => {
            const del = e.target.closest("[data-del]");
            if (!del) return;
            const id = Number(del.dataset.del);
            todos = todos.filter((t) => t.id !== id);
            saveTodos();
            renderTodos();
          });

          h.q('[data-act="clearDone"]').addEventListener("click", () => {
            const before = todos.length;
            todos = todos.filter((t) => !t.done);
            saveTodos();
            renderTodos();
            if (todos.length < before) h.toast("تم حذف العناصر المنجزة");
          });

          h.q('[data-act="copyTodo"]').addEventListener("click", () => {
            if (!todos.length) return;
            const text = todos.map((t) => `${t.done ? "☑" : "☐"} ${t.text}`).join("\n");
            h.copy(text);
          });

          // المفكرة النصية
          const noteArea = h.q('[data-f="noteArea"]');
          noteArea.value = h.store.get("quickNoteText", "");

          function updateNoteMeta() {
            const val = noteArea.value;
            const words = val.trim() ? val.trim().split(/\s+/).length : 0;
            h.q('[data-out="noteStats"]').textContent = `${val.length} حرف • ${words} كلمة`;
          }

          noteArea.addEventListener("input", () => {
            h.store.set("quickNoteText", noteArea.value);
            updateNoteMeta();
          });

          h.q('[data-act="copyNote"]').addEventListener("click", () => h.copy(noteArea.value));
          h.q('[data-act="clearNote"]').addEventListener("click", () => {
            noteArea.value = "";
            h.store.set("quickNoteText", "");
            updateNoteMeta();
            h.toast("تم مسح المفكرة");
          });

          renderTodos();
          updateNoteMeta();
        }
      }
    ]
  });
})();