/* =========================================================
   ❤️ قسم الصحة والرياضة (5 أدوات) — tools-health.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  ToolboxEngine.registerGroup({
    id: "health-sport",
    name: "الصحة والرياضة",
    icon: "❤️",
    tools: [
      /* 40. حاسبة نسبة الدهون في الجسم (طريقة القياسات US Navy) */
      {
        id: "body-fat",
        title: "حاسبة نسبة الدهون في الجسم",
        shortTitle: "نسبة الدهون بالقياسات",
        subtitle: "احسب نسبة الدهون والكتلة العضلية الصافية بدقة باستخدام قياس الخصر والرقبة والطول",
        keywords: "دهون جسم خصر رقبة كتلة عضلية صافية لياقة تنشيف سمنة navy body fat",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>الجنس</label>
                <select data-f="gender">
                  <option value="male" selected>ذكر</option>
                  <option value="female">أنثى</option>
                </select>
              </div>
              <div class="field">
                <label>الوزن الحالي (كغم)</label>
                <input type="number" data-f="weight" inputmode="decimal" value="76" min="20" step="0.5">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>الطول (سم)</label>
                <input type="number" data-f="height" inputmode="decimal" value="175" min="100" step="0.5">
              </div>
              <div class="field">
                <label>محيط الرقبة (سم)</label>
                <input type="number" data-f="neck" inputmode="decimal" value="38" min="20" step="0.5">
              </div>
              <div class="field">
                <label>محيط الخصر (سم)</label>
                <input type="number" data-f="waist" inputmode="decimal" value="84" min="40" step="0.5">
              </div>
            </div>

            <div class="field" data-wrap="hip" hidden>
              <label>محيط الورك / الأرداف (سم — مطلوب للإناث)</label>
              <input type="number" data-f="hip" inputmode="decimal" value="96" min="50" step="0.5">
            </div>

            <div class="hero-result-box" data-box="hero">
              <span class="hero-label">نسبة الدهون التقديرية في الجسم</span>
              <strong class="hero-value" data-out="bfPct">15.8%</strong>
              <div class="bmi-status-pill" data-out="cat">لياقة ممتازة</div>
              <div class="hero-sub-grid">
                <div><small>وزن الدهون في الجسم</small><b data-out="fatMass">12.0 كغم</b></div>
                <div><small>الكتلة الصافية (عضلات وعظام)</small><b data-out="leanMass">64.0 كغم</b></div>
                <div><small>نسبة الخصر إلى الطول (WHtR)</small><b data-out="whtr">0.48 (صحي)</b></div>
                <div><small>نطاق اللياقة المثالي</small><b data-out="idealRange">14% – 17%</b></div>
              </div>
              <p class="hero-note">تُقاس الرقبة أسفل الحنجرة، والخصر عند مستوى السرة للرجال أو أضيق نقطة للنساء.</p>
            </div>
          </div>
        `,
        init(root, h) {
          const genderSel = h.q('[data-f="gender"]');
          const hipWrap = h.q('[data-wrap="hip"]');

          function calc() {
            const isFemale = genderSel.value === "female";
            hipWrap.hidden = !isFemale;

            const weight = Math.max(1, h.num('[data-f="weight"]', 75));
            const height = Math.max(50, h.num('[data-f="height"]', 175));
            const neck = Math.max(10, h.num('[data-f="neck"]', 38));
            const waist = Math.max(20, h.num('[data-f="waist"]', 84));
            const hip = Math.max(20, h.num('[data-f="hip"]', 96));

            let bf = NaN;
            if (!isFemale) {
              const diff = waist - neck;
              if (diff > 0) {
                bf = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(height)) - 450;
              }
            } else {
              const diff = waist + hip - neck;
              if (diff > 0) {
                bf = 495 / (1.29579 - 0.35004 * Math.log10(diff) + 0.221 * Math.log10(height)) - 450;
              }
            }

            const whtr = waist / height;
            const whtrNote = whtr < 0.5 ? "صحي ✅" : whtr < 0.6 ? "زيادة متوسطة" : "مرتفع ⚠️";
            h.q('[data-out="whtr"]').textContent = `${h.fmt(whtr, 2)} (${whtrNote})`;
            h.q('[data-out="idealRange"]').textContent = isFemale ? "21% – 24%" : "14% – 17%";

            if (!Number.isFinite(bf) || bf < 2 || bf > 70) {
              h.q('[data-out="bfPct"]').textContent = "تأكد من القياسات";
              h.q('[data-out="cat"]').textContent = "الخصر يجب أن يكون أكبر من الرقبة";
              h.q('[data-out="fatMass"]').textContent = "—";
              h.q('[data-out="leanMass"]').textContent = "—";
              return;
            }

            const fatMass = weight * (bf / 100);
            const leanMass = weight - fatMass;

            let cat = "";
            if (!isFemale) {
              if (bf < 6) cat = "دهون أساسية (منخفض جداً)";
              else if (bf < 14) cat = "مستوى رياضي 🏅";
              else if (bf < 18) cat = "لياقة ممتازة ✅";
              else if (bf < 25) cat = "متوسط / طبيعي";
              else cat = "نسبة دهون مرتفعة (سمنة)";
            } else {
              if (bf < 14) cat = "دهون أساسية (منخفض جداً)";
              else if (bf < 21) cat = "مستوى رياضي 🏅";
              else if (bf < 25) cat = "لياقة ممتازة ✅";
              else if (bf < 32) cat = "متوسط / طبيعي";
              else cat = "نسبة دهون مرتفعة (سمنة)";
            }

            h.q('[data-out="bfPct"]').textContent = `${h.fmt(bf, 1)}%`;
            h.q('[data-out="cat"]').textContent = cat;
            h.q('[data-out="fatMass"]').textContent = `${h.fmt(fatMass, 1)} كغم`;
            h.q('[data-out="leanMass"]').textContent = `${h.fmt(leanMass, 1)} كغم`;
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 41. حاسبة الماكروز (بروتين / كارب / دهون) */
      {
        id: "macros-calc",
        title: "حاسبة الماكروز (بروتين / كارب / دهون)",
        shortTitle: "حاسبة الماكروز والتغذية",
        subtitle: "قسّم سعراتك اليومية إلى غرامات بروتين وكربوهيدرات ودهون حسب هدفك وعدد وجباتك",
        keywords: "ماكروز بروتين كارب كربوهيدرات دهون سعرات تغذية تنشيف ضخامة كيتو دايت جيم",
        html: `
          <div class="card">
            <div class="chip-presets">
              <span>أنظمة جاهزة:</span>
              <button type="button" class="preset-chip" data-mp="30,40,30">متوازن (30/40/30)</button>
              <button type="button" class="preset-chip" data-mp="40,30,30">تنشيف (40/30/30)</button>
              <button type="button" class="preset-chip" data-mp="30,50,20">ضخامة (30/50/20)</button>
              <button type="button" class="preset-chip" data-mp="40,20,40">لو كارب (40/20/40)</button>
              <button type="button" class="preset-chip" data-mp="25,5,70">كيتو (25/5/70)</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>إجمالي السعرات اليومية (kcal)</label>
                <input type="number" data-f="cals" inputmode="numeric" value="2200" min="500" step="50">
              </div>
              <div class="field">
                <label>عدد الوجبات يومياً</label>
                <input type="number" data-f="meals" inputmode="numeric" value="3" min="1" max="8">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>البروتين (%)</label>
                <input type="number" data-f="pPct" inputmode="numeric" value="30" min="0" max="100">
              </div>
              <div class="field">
                <label>الكاربوهيدرات (%)</label>
                <input type="number" data-f="cPct" inputmode="numeric" value="40" min="0" max="100">
              </div>
              <div class="field">
                <label>الدهون الصحية (%)</label>
                <input type="number" data-f="fPct" inputmode="numeric" value="30" min="0" max="100">
              </div>
            </div>

            <div class="mini-result-bar" data-out="sumBar">
              <span>مجموع النسب المئوية:</span>
              <strong data-out="sumPct">100% ✅</strong>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الاحتياج اليومي بالغرامات</span>
              <strong class="hero-value hero-sm" data-out="summary">165غ بروتين • 220غ كارب • 73غ دهون</strong>
              <div class="hero-sub-grid">
                <div><small>🥩 البروتين (4 سعرات/غ)</small><b data-out="pOut">165 غ (660 سعرة)</b></div>
                <div><small>🍚 الكاربوهيدرات (4 سعرات/غ)</small><b data-out="cOut">220 غ (880 سعرة)</b></div>
                <div><small>🥑 الدهون (9 سعرات/غ)</small><b data-out="fOut">73 غ (660 سعرة)</b></div>
                <div><small>🍽️ السعرات لكل وجبة</small><b data-out="mealCal">733 سعرة / وجبة</b></div>
              </div>
              <button type="button" class="tbx-copy-btn" data-act="copy">📋 نسخ خطة الماكروز</button>
            </div>

            <div class="section-divider"><span>تقسيم الحصة للوجبة الواحدة</span></div>
            <div class="tbx-stat-grid">
              <div class="tbx-stat-box"><small>بروتين / وجبة</small><strong data-out="pmOut">55 غ</strong></div>
              <div class="tbx-stat-box"><small>كارب / وجبة</small><strong data-out="cmOut">73 غ</strong></div>
              <div class="tbx-stat-box"><small>دهون / وجبة</small><strong data-out="fmOut">24 غ</strong></div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const cals = Math.max(0, h.num('[data-f="cals"]', 2000));
            const meals = Math.max(1, Math.round(h.num('[data-f="meals"]', 3)));
            const pPct = Math.max(0, h.num('[data-f="pPct"]', 0));
            const cPct = Math.max(0, h.num('[data-f="cPct"]', 0));
            const fPct = Math.max(0, h.num('[data-f="fPct"]', 0));

            const sum = pPct + cPct + fPct;
            const sumEl = h.q('[data-out="sumPct"]');
            sumEl.textContent = sum === 100 ? "100% ✅" : `${h.fmt(sum, 1)}% (يجب أن يساوي 100%)`;
            sumEl.style.color = sum === 100 ? "var(--green)" : "var(--red)";

            const norm = sum > 0 ? sum : 100;
            const pCal = cals * (pPct / norm);
            const cCal = cals * (cPct / norm);
            const fCal = cals * (fPct / norm);

            const pG = pCal / 4;
            const cG = cCal / 4;
            const fG = fCal / 9;

            h.q('[data-out="summary"]').textContent =
              `${Math.round(pG)}غ بروتين • ${Math.round(cG)}غ كارب • ${Math.round(fG)}غ دهون`;
            h.q('[data-out="pOut"]').textContent = `${h.fmt(pG, 0)} غ (${h.fmt(pCal, 0)} سعرة)`;
            h.q('[data-out="cOut"]').textContent = `${h.fmt(cG, 0)} غ (${h.fmt(cCal, 0)} سعرة)`;
            h.q('[data-out="fOut"]').textContent = `${h.fmt(fG, 0)} غ (${h.fmt(fCal, 0)} سعرة)`;
            h.q('[data-out="mealCal"]').textContent = `${h.fmt(cals / meals, 0)} سعرة / وجبة`;

            h.q('[data-out="pmOut"]').textContent = `${h.fmt(pG / meals, 1)} غ`;
            h.q('[data-out="cmOut"]').textContent = `${h.fmt(cG / meals, 1)} غ`;
            h.q('[data-out="fmOut"]').textContent = `${h.fmt(fG / meals, 1)} غ`;
          }

          h.on("input", "input", calc);

          h.qa("[data-mp]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const [p, c, f] = btn.dataset.mp.split(",");
              h.q('[data-f="pPct"]').value = p;
              h.q('[data-f="cPct"]').value = c;
              h.q('[data-f="fPct"]').value = f;
              calc();
            });
          });

          h.q('[data-act="copy"]').addEventListener("click", () => {
            const cals = h.num('[data-f="cals"]', 2000);
            const meals = h.num('[data-f="meals"]', 3);
            const text = [
              `خطة الماكروز اليومية (${cals} سعرة — ${meals} وجبات):`,
              `• البروتين: ${h.q('[data-out="pOut"]').textContent} (${h.q('[data-out="pmOut"]').textContent}/وجبة)`,
              `• الكارب: ${h.q('[data-out="cOut"]').textContent} (${h.q('[data-out="cmOut"]').textContent}/وجبة)`,
              `• الدهون: ${h.q('[data-out="fOut"]').textContent} (${h.q('[data-out="fmOut"]').textContent}/وجبة)`
            ].join("\n");
            h.copy(text);
          });

          calc();
        }
      },

      /* 42. حاسبة نبضات القلب للتمرين */
      {
        id: "heart-rate",
        title: "حاسبة نبضات القلب للتمرين",
        shortTitle: "نبضات القلب ونطاقات التمرين",
        subtitle: "حدّد نطاق النبضات المثالي لحرق الدهون والكارديو واللياقة حسب عمرك ونبض الراحة",
        keywords: "نبض نبضات قلب تمرين كارديو حرق دهون رياضة لياقة bpm كارفونن",
        html: `
          <div class="card">
            <div class="input-grid three-cols">
              <div class="field">
                <label>العمر (سنة)</label>
                <input type="number" data-f="age" inputmode="numeric" value="25" min="10" max="100">
              </div>
              <div class="field">
                <label>نبض الراحة (BPM)</label>
                <input type="number" data-f="rhr" inputmode="numeric" value="65" min="35" max="120">
              </div>
              <div class="field">
                <label>طريقة الحساب</label>
                <select data-f="method">
                  <option value="karvonen" selected>كارفونن (أدق بنبض الراحة)</option>
                  <option value="basic">القياسية (% من الأقصى)</option>
                </select>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">أقصى معدل لنبضات القلب (Max HR)</span>
              <strong class="hero-value" data-out="maxHr">195 نبضة / دقيقة</strong>
              <div class="hero-sub-grid">
                <div><small>🔥 نطاق حرق الدهون (60–70%)</small><b data-out="fatZone">143 – 156 BPM</b></div>
                <div><small>🏃 نطاق الكارديو (70–80%)</small><b data-out="cardioZone">156 – 169 BPM</b></div>
                <div><small>احتياطي النبض (HRR)</small><b data-out="hrr">130 BPM</b></div>
                <div><small>معادلة تاناكا (بديلة أدق)</small><b data-out="tanaka">191 BPM</b></div>
              </div>
            </div>

            <div class="section-divider"><span>نطاقات التمرين الخمسة الكاملة</span></div>
            <div class="tbx-table-wrap">
              <table class="tbx-table">
                <thead>
                  <tr>
                    <th>النطاق</th>
                    <th>الشدة</th>
                    <th>النبض (BPM)</th>
                    <th>الهدف</th>
                  </tr>
                </thead>
                <tbody data-out="zones"></tbody>
              </table>
            </div>
          </div>
        `,
        init(root, h) {
          const ZONES = [
            { name: "Z1", min: 0.5, max: 0.6, goal: "إحماء واستشفاء خفيف", highlight: false },
            { name: "Z2", min: 0.6, max: 0.7, goal: "حرق الدهون والتحمل 🔥", highlight: true },
            { name: "Z3", min: 0.7, max: 0.8, goal: "كارديو ولياقة القلب 🏃", highlight: true },
            { name: "Z4", min: 0.8, max: 0.9, goal: "مجهود عالٍ ورفع السرعة ⚡", highlight: false },
            { name: "Z5", min: 0.9, max: 1.0, goal: "أقصى مجهود (فترات قصيرة)", highlight: false }
          ];

          function calc() {
            const age = Math.max(10, Math.min(100, h.num('[data-f="age"]', 25)));
            const rhr = Math.max(35, Math.min(120, h.num('[data-f="rhr"]', 65)));
            const method = h.q('[data-f="method"]').value;

            const maxHr = Math.round(220 - age);
            const tanaka = Math.round(208 - 0.7 * age);
            const hrr = Math.max(20, maxHr - rhr);

            const zoneBpm = (pct) =>
              method === "karvonen" ? Math.round(rhr + hrr * pct) : Math.round(maxHr * pct);

            h.q('[data-out="maxHr"]').textContent = `${maxHr} نبضة / دقيقة`;
            h.q('[data-out="fatZone"]').textContent = `${zoneBpm(0.6)} – ${zoneBpm(0.7)} BPM`;
            h.q('[data-out="cardioZone"]').textContent = `${zoneBpm(0.7)} – ${zoneBpm(0.8)} BPM`;
            h.q('[data-out="hrr"]').textContent = `${hrr} BPM`;
            h.q('[data-out="tanaka"]').textContent = `${tanaka} BPM`;

            h.q('[data-out="zones"]').innerHTML = ZONES.map(
              (z) => `
              <tr class="${z.highlight ? "is-active-row" : ""}">
                <td><strong>${z.name}</strong></td>
                <td>${Math.round(z.min * 100)}–${Math.round(z.max * 100)}%</td>
                <td><strong>${zoneBpm(z.min)} – ${zoneBpm(z.max)}</strong></td>
                <td>${z.goal}</td>
              </tr>`
            ).join("");
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 43. حاسبة الخطوات والمشي وإيقاع الجري (Pace) */
      {
        id: "steps-pace",
        title: "حاسبة الخطوات والمشي والجري (Pace)",
        shortTitle: "الخطوات والمشي والجري",
        subtitle: "حوّل عدد خطواتك إلى مسافة وسعرات محروقة، أو احسب سرعة وإيقاع الجري لكل كيلومتر",
        keywords: "خطوات مشي جري ركض pace كيلومتر سعرات حرق مسافة ماراثون رياضة",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="steps">👟 الخطوات ← المسافة والسعرات</button>
            <button type="button" class="sub-tab" data-st="pace">🏃 إيقاع وسرعة الجري (Pace)</button>
          </div>

          <div class="card" data-sp="steps">
            <div class="chip-presets">
              <span>أهداف يومية:</span>
              <button type="button" class="preset-chip" data-stp="5000">5,000 خطوة</button>
              <button type="button" class="preset-chip" data-stp="8000">8,000 خطوة</button>
              <button type="button" class="preset-chip" data-stp="10000">10,000 خطوة</button>
              <button type="button" class="preset-chip" data-stp="15000">15,000 خطوة</button>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>عدد الخطوات</label>
                <input type="number" data-f="steps" inputmode="numeric" value="10000" min="0">
              </div>
              <div class="field">
                <label>الطول (سم)</label>
                <input type="number" data-f="height" inputmode="decimal" value="175" min="100">
              </div>
              <div class="field">
                <label>الوزن (كغم)</label>
                <input type="number" data-f="weight" inputmode="decimal" value="75" min="25">
              </div>
            </div>

            <div class="field">
              <label>شدة المشي</label>
              <select data-f="intensity">
                <option value="0.65">مشي هادئ (≈ 4 كم/س)</option>
                <option value="0.75" selected>مشي معتدل/سريع (≈ 5.5 كم/س)</option>
                <option value="0.98">هرولة / جري خفيف (≈ 8 كم/س)</option>
              </select>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">المسافة المقطوعة التقديرية</span>
              <strong class="hero-value" data-out="distKm">7.26 كم</strong>
              <div class="hero-sub-grid">
                <div><small>السعرات المحروقة تقريباً</small><b data-out="cals">408 سعرة</b></div>
                <div><small>طول الخطوة التقديري</small><b data-out="stride">72.6 سم</b></div>
                <div><small>المدة التقريبية</small><b data-out="walkTime">≈ 1 ساعة و 20 د</b></div>
                <div><small>بالميل (Miles)</small><b data-out="distMi">4.51 ميل</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="pace" hidden>
            <div class="field">
              <label>المسافة المقطوعة (كيلومتر)</label>
              <input type="number" data-f="pDist" inputmode="decimal" value="5" min="0.1" step="0.1">
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>ساعات</label>
                <input type="number" data-f="pHr" inputmode="numeric" value="0" min="0">
              </div>
              <div class="field">
                <label>دقائق</label>
                <input type="number" data-f="pMin" inputmode="numeric" value="28" min="0" max="59">
              </div>
              <div class="field">
                <label>ثوانٍ</label>
                <input type="number" data-f="pSec" inputmode="numeric" value="30" min="0" max="59">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">إيقاع الجري (Pace لكل كيلومتر)</span>
              <strong class="hero-value" data-out="paceKm" dir="ltr">5:42 / km</strong>
              <div class="hero-sub-grid">
                <div><small>متوسط السرعة</small><b data-out="speedKmh">10.53 كم/س</b></div>
                <div><small>الإيقاع لكل ميل</small><b data-out="paceMi" dir="ltr">9:10 / mi</b></div>
                <div><small>توقع مسافة 10 كم</small><b data-out="est10k" dir="ltr">00:57:00</b></div>
                <div><small>توقع نصف ماراثون (21.1 كم)</small><b data-out="estHalf" dir="ltr">02:00:16</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const pad2 = (n) => String(Math.floor(Math.abs(n))).padStart(2, "0");

          function fmtPace(secPerUnit) {
            if (!Number.isFinite(secPerUnit) || secPerUnit <= 0) return "—";
            const total = Math.round(secPerUnit);
            return `${Math.floor(total / 60)}:${pad2(total % 60)}`;
          }

          function fmtHMS(totalSec) {
            if (!Number.isFinite(totalSec) || totalSec <= 0) return "—";
            const s = Math.round(totalSec);
            const hr = Math.floor(s / 3600);
            const min = Math.floor((s % 3600) / 60);
            const sec = s % 60;
            return `${pad2(hr)}:${pad2(min)}:${pad2(sec)}`;
          }

          function calcSteps() {
            const steps = Math.max(0, h.num('[data-f="steps"]'));
            const height = Math.max(100, h.num('[data-f="height"]', 175));
            const weight = Math.max(20, h.num('[data-f="weight"]', 75));
            const factor = h.num('[data-f="intensity"]', 0.75);

            const strideCm = height * 0.415;
            const distKm = (steps * (strideCm / 100)) / 1000;
            const cals = distKm * weight * factor;
            const spm = factor > 0.9 ? 150 : factor > 0.7 ? 115 : 95;
            const mins = Math.round(steps / spm);
            const hr = Math.floor(mins / 60);
            const rm = mins % 60;

            h.q('[data-out="distKm"]').textContent = `${h.fmt(distKm, 2)} كم`;
            h.q('[data-out="cals"]').textContent = `${h.fmt(cals, 0)} سعرة`;
            h.q('[data-out="stride"]').textContent = `${h.fmt(strideCm, 1)} سم`;
            h.q('[data-out="walkTime"]').textContent = hr > 0 ? `≈ ${hr} س و ${rm} د` : `≈ ${rm} دقيقة`;
            h.q('[data-out="distMi"]').textContent = `${h.fmt(distKm / 1.60934, 2)} ميل`;
          }

          function calcPace() {
            const dist = Math.max(0.01, h.num('[data-f="pDist"]', 5));
            const totalSec =
              Math.max(0, h.num('[data-f="pHr"]')) * 3600 +
              Math.max(0, h.num('[data-f="pMin"]')) * 60 +
              Math.max(0, h.num('[data-f="pSec"]'));

            if (totalSec <= 0) {
              h.q('[data-out="paceKm"]').textContent = "—";
              h.q('[data-out="speedKmh"]').textContent = "—";
              h.q('[data-out="paceMi"]').textContent = "—";
              h.q('[data-out="est10k"]').textContent = "—";
              h.q('[data-out="estHalf"]').textContent = "—";
              return;
            }

            const secPerKm = totalSec / dist;
            const speed = dist / (totalSec / 3600);

            h.q('[data-out="paceKm"]').textContent = `${fmtPace(secPerKm)} / km`;
            h.q('[data-out="speedKmh"]').textContent = `${h.fmt(speed, 2)} كم/س`;
            h.q('[data-out="paceMi"]').textContent = `${fmtPace(secPerKm * 1.60934)} / mi`;
            h.q('[data-out="est10k"]').textContent = fmtHMS(secPerKm * 10);
            h.q('[data-out="estHalf"]').textContent = fmtHMS(secPerKm * 21.0975);
          }

          h.on('[data-f="steps"], [data-f="height"], [data-f="weight"], [data-f="intensity"]', "input change", calcSteps);
          h.on('[data-f="pDist"], [data-f="pHr"], [data-f="pMin"], [data-f="pSec"]', "input", calcPace);

          h.qa("[data-stp]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="steps"]').value = btn.dataset.stp;
              calcSteps();
            });
          });

          calcSteps();
          calcPace();
        }
      },

      /* 44. حاسبة الوزن المثالي بـ 4 معادلات عالمية */
      {
        id: "ideal-weight",
        title: "حاسبة الوزن المثالي بـ 4 معادلات عالمية",
        shortTitle: "الوزن المثالي (4 معادلات)",
        subtitle: "قارن وزنك المثالي عبر أشهر 4 معادلات طبية (ديفين، روبنسون، ميلر، هاموي) مع المتوسط الدقيق",
        keywords: "وزن مثالي طول ديفين روبنسون ميلر هاموي صحة رشاقة جسم",
        html: `
          <div class="card">
            <div class="input-grid three-cols">
              <div class="field">
                <label>الجنس</label>
                <select data-f="gender">
                  <option value="male" selected>ذكر</option>
                  <option value="female">أنثى</option>
                </select>
              </div>
              <div class="field">
                <label>الطول (سم)</label>
                <input type="number" data-f="height" inputmode="decimal" value="175" min="130" max="230">
              </div>
              <div class="field">
                <label>وزنك الحالي (اختياري)</label>
                <input type="number" data-f="curWt" inputmode="decimal" value="76" min="0" step="0.5">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">متوسط الوزن المثالي (المعادلات الأربع)</span>
              <strong class="hero-value" data-out="avg">69.7 كغم</strong>
              <div class="hero-sub-grid">
                <div><small>نطاق الوزن الصحي (BMI 18.5–24.9)</small><b data-out="bmiRange">56.7 – 76.3 كغم</b></div>
                <div><small>الفرق عن وزنك الحالي</small><b data-out="diffOut">+6.3 كغم فوق المتوسط</b></div>
              </div>
            </div>

            <div class="section-divider"><span>تفصيل المعادلات الطبية الأربع</span></div>
            <div class="tbx-kv-list">
              <div class="tbx-kv-item">
                <span>معادلة ديفين (Devine — 1974)</span>
                <strong data-out="devine">—</strong>
              </div>
              <div class="tbx-kv-item">
                <span>معادلة روبنسون (Robinson — 1983)</span>
                <strong data-out="robinson">—</strong>
              </div>
              <div class="tbx-kv-item">
                <span>معادلة ميلر (Miller — 1983)</span>
                <strong data-out="miller">—</strong>
              </div>
              <div class="tbx-kv-item">
                <span>معادلة هاموي (Hamwi — 1964)</span>
                <strong data-out="hamwi">—</strong>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const isMale = h.q('[data-f="gender"]').value === "male";
            const heightCm = Math.max(120, Math.min(240, h.num('[data-f="height"]', 175)));
            const curWt = h.num('[data-f="curWt"]', 0);

            const inches = heightCm / 2.54;
            const over5ft = inches - 60;

            const devine = Math.max(30, (isMale ? 50.0 : 45.5) + 2.3 * over5ft);
            const robinson = Math.max(30, (isMale ? 52.0 : 49.0) + (isMale ? 1.9 : 1.7) * over5ft);
            const miller = Math.max(30, (isMale ? 56.2 : 53.1) + (isMale ? 1.41 : 1.36) * over5ft);
            const hamwi = Math.max(30, (isMale ? 48.0 : 45.5) + (isMale ? 2.7 : 2.2) * over5ft);

            const avg = (devine + robinson + miller + hamwi) / 4;
            const hm = heightCm / 100;
            const minBmi = 18.5 * hm * hm;
            const maxBmi = 24.9 * hm * hm;

            h.q('[data-out="avg"]').textContent = `${h.fmt(avg, 1)} كغم`;
            h.q('[data-out="bmiRange"]').textContent = `${h.fmt(minBmi, 1)} – ${h.fmt(maxBmi, 1)} كغم`;
            h.q('[data-out="devine"]').textContent = `${h.fmt(devine, 1)} كغم`;
            h.q('[data-out="robinson"]').textContent = `${h.fmt(robinson, 1)} كغم`;
            h.q('[data-out="miller"]').textContent = `${h.fmt(miller, 1)} كغم`;
            h.q('[data-out="hamwi"]').textContent = `${h.fmt(hamwi, 1)} كغم`;

            if (curWt > 0) {
              const diff = curWt - avg;
              if (Math.abs(diff) < 1) {
                h.q('[data-out="diffOut"]').textContent = "قريب جداً من المثالي ✅";
              } else if (diff > 0) {
                h.q('[data-out="diffOut"]').textContent = `+${h.fmt(diff, 1)} كغم فوق المتوسط`;
              } else {
                h.q('[data-out="diffOut"]').textContent = `−${h.fmt(Math.abs(diff), 1)} كغم تحت المتوسط`;
              }
            } else {
              h.q('[data-out="diffOut"]').textContent = "أدخل وزنك للمقارنة";
            }
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      }
    ]
  });
})();