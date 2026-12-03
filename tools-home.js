/* =========================================================
   🏠 قسم المنزل، الطبخ، والحياة اليومية (6 أدوات) — tools-home.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  ToolboxEngine.registerGroup({
    id: "home-daily",
    name: "المنزل والطبخ والحياة اليومية",
    icon: "🏠",
    tools: [
      /* 34. معدّل مقادير الوصفات */
      {
        id: "recipe-scaler",
        title: "معدّل مقادير الوصفات",
        shortTitle: "معدّل مقادير الوصفات",
        subtitle: "اضبط مقادير أي طبخة أو حلوى تلقائياً لتناسب عدد الأشخاص المطلوب",
        keywords: "وصفات طبخ مقادير مطبخ اشخاص كوب غرام مضاعفة تعديل اكل",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>العدد الأصلي للأشخاص (في الوصفة)</label>
                <input type="number" data-f="origServ" inputmode="decimal" value="4" min="0.5" step="0.5">
              </div>
              <div class="field">
                <label>العدد المطلوب تحضيره</label>
                <input type="number" data-f="newServ" inputmode="decimal" value="6" min="0.5" step="0.5">
              </div>
            </div>

            <div class="chip-presets">
              <span>مضاعفة سريعة:</span>
              <button type="button" class="preset-chip" data-mult="0.5">النصف (×0.5)</button>
              <button type="button" class="preset-chip" data-mult="1.5">×1.5</button>
              <button type="button" class="preset-chip" data-mult="2">الضعف (×2)</button>
              <button type="button" class="preset-chip" data-mult="3">×3</button>
            </div>

            <div class="section-divider"><span>مكونات الوصفة الأصلية</span></div>
            <div class="tbx-dynamic-list" data-list="ing"></div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="add">＋ إضافة مكوّن</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="clear">تصفير</button>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">معامل التحويل للوصفة</span>
              <strong class="hero-value hero-sm" data-out="factor">×1.50 (من 4 إلى 6 أشخاص)</strong>
              <button type="button" class="tbx-copy-btn" data-act="copy">📋 نسخ المقادير المعدّلة</button>
            </div>

            <div class="section-divider"><span>المقادير الجديدة الجاهزة للطبخ</span></div>
            <div class="tbx-kv-list" data-out="scaledList"></div>
          </div>
        `,
        init(root, h) {
          const listEl = h.q('[data-list="ing"]');
          const scaledEl = h.q('[data-out="scaledList"]');
          let items = [
            { name: "رز (تمن)", qty: 2, unit: "كوب" },
            { name: "ماء", qty: 3, unit: "كوب" },
            { name: "زيت نباتي", qty: 3, unit: "ملعقة طعام" },
            { name: "ملح", qty: 1, unit: "ملعقة شاي" },
            { name: "لحم / دجاج", qty: 500, unit: "غرام" }
          ];

          function renderInputs() {
            listEl.innerHTML = items
              .map(
                (it, i) => `
              <div class="tbx-row-item" data-idx="${i}">
                <input type="text" data-k="name" value="${h.escape(it.name)}" placeholder="المكوّن">
                <input type="number" data-k="qty" inputmode="decimal" value="${it.qty}" min="0" step="any" placeholder="الكمية">
                <input type="text" data-k="unit" value="${h.escape(it.unit)}" placeholder="الوحدة">
                <button type="button" class="tbx-del-btn" data-del="${i}" title="حذف">✕</button>
              </div>`
              )
              .join("");
            calc();
          }

          function calc() {
            const orig = Math.max(0.1, h.num('[data-f="origServ"]', 1));
            const target = Math.max(0.1, h.num('[data-f="newServ"]', 1));
            const factor = target / orig;

            h.q('[data-out="factor"]').textContent = `×${h.fmt(factor, 2)} (من ${h.fmt(orig, 1)} إلى ${h.fmt(target, 1)} أشخاص)`;

            if (!items.length) {
              scaledEl.innerHTML = `<div class="tbx-empty">أضف مكونات الوصفة في الأعلى</div>`;
              return;
            }

            scaledEl.innerHTML = items
              .map((it) => {
                const newQty = (Number(it.qty) || 0) * factor;
                return `
                  <div class="tbx-kv-item">
                    <span>${h.escape(it.name || "مكوّن")}</span>
                    <strong>${h.fmt(newQty, 2)} ${h.escape(it.unit || "")}</strong>
                  </div>`;
              })
              .join("");
          }

          listEl.addEventListener("input", (e) => {
            const row = e.target.closest("[data-idx]");
            if (!row) return;
            const idx = Number(row.dataset.idx);
            const k = e.target.dataset.k;
            if (!items[idx] || !k) return;
            items[idx][k] = k === "qty" ? h.num(e.target, 0) : e.target.value;
            calc();
          });

          listEl.addEventListener("click", (e) => {
            const del = e.target.closest("[data-del]");
            if (!del) return;
            if (items.length <= 1) {
              h.toast("يجب بقاء مكوّن واحد على الأقل");
              return;
            }
            items.splice(Number(del.dataset.del), 1);
            renderInputs();
          });

          h.q('[data-act="add"]').addEventListener("click", () => {
            items.push({ name: "", qty: 1, unit: "كوب" });
            renderInputs();
          });

          h.q('[data-act="clear"]').addEventListener("click", () => {
            items = [{ name: "مكوّن 1", qty: 1, unit: "كوب" }];
            renderInputs();
          });

          h.qa("[data-mult]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const orig = Math.max(0.5, h.num('[data-f="origServ"]', 4));
              h.q('[data-f="newServ"]').value = h.fmt(orig * Number(btn.dataset.mult), 2).replace(/,/g, "");
              calc();
            });
          });

          h.q('[data-act="copy"]').addEventListener("click", () => {
            const orig = Math.max(0.1, h.num('[data-f="origServ"]', 1));
            const target = Math.max(0.1, h.num('[data-f="newServ"]', 1));
            const factor = target / orig;
            const lines = [`مقادير الوصفة لـ ${h.fmt(target, 1)} أشخاص:`];
            items.forEach((it) => {
              const q = (Number(it.qty) || 0) * factor;
              lines.push(`• ${it.name || "مكوّن"}: ${h.fmt(q, 2)} ${it.unit || ""}`.trim());
            });
            h.copy(lines.join("\n"));
          });

          h.on('[data-f="origServ"], [data-f="newServ"]', "input", calc);
          renderInputs();
        }
      },

      /* 35. حاسبة سعة خزان الماء */
      {
        id: "water-tank",
        title: "حاسبة سعة خزان الماء",
        shortTitle: "سعة خزان الماء (التانكي)",
        subtitle: "احسب سعة التانكي الأسطواني أو المستطيل باللتر والمتر المكعب والكمية الحالية للماء",
        keywords: "خزان ماء تانكي سعة لتر متر مكعب اسطواني مستطيل امتلاء وزن",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>شكل الخزان</label>
                <select data-f="shape">
                  <option value="cyl_v" selected>أسطواني عمودي (قياسي)</option>
                  <option value="cyl_h">أسطواني أفقي (نائم)</option>
                  <option value="rect">مستطيل / مكعب</option>
                </select>
              </div>
              <div class="field">
                <label>وحدة القياس</label>
                <select data-f="unit">
                  <option value="cm" selected>سنتيمتر (سم)</option>
                  <option value="m">متر (م)</option>
                </select>
              </div>
            </div>

            <div class="input-grid three-cols" data-wrap="dims"></div>

            <div class="tbx-range-wrap">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:6px;">
                <span>مستوى امتلاء الماء الحالي</span>
                <span style="color:var(--accent-bright)" data-out="fillLbl">75%</span>
              </div>
              <input type="range" data-f="fillPct" min="0" max="100" value="75">
            </div>

            <div class="tbx-tank-wrap">
              <div class="tbx-tank-visual">
                <div class="tbx-tank-water" data-out="waterBar" style="height:75%;"></div>
                <div class="tbx-tank-pct" data-out="waterPct">75%</div>
              </div>
              <div style="flex:1;min-width:0;">
                <div class="tbx-kv-list" style="margin-top:0;">
                  <div class="tbx-kv-item">
                    <span>الماء الموجود حالياً</span>
                    <strong data-out="curLiters">—</strong>
                  </div>
                  <div class="tbx-kv-item">
                    <span>الفراغ المتبقي للامتلاء</span>
                    <strong data-out="remLiters">—</strong>
                  </div>
                  <div class="tbx-kv-item">
                    <span>وزن الماء الحالي تقريباً</span>
                    <strong data-out="waterWeight">—</strong>
                  </div>
                </div>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">السعة الكلية للخزان</span>
              <strong class="hero-value" data-out="totalLiters">—</strong>
              <div class="hero-sub-grid">
                <div><small>بالمتر المكعب (m³)</small><b data-out="totalM3">—</b></div>
                <div><small>بالغالون الأمريكي (US Gal)</small><b data-out="totalGal">—</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const shapeSel = h.q('[data-f="shape"]');
          const unitSel = h.q('[data-f="unit"]');
          const dimsWrap = h.q('[data-wrap="dims"]');

          function buildDims() {
            const sh = shapeSel.value;
            const u = unitSel.value === "m" ? "م" : "سم";
            const isM = unitSel.value === "m";

            if (sh === "rect") {
              dimsWrap.innerHTML = `
                <div class="field"><label>الطول (${u})</label><input type="number" data-d="l" inputmode="decimal" value="${isM ? 2 : 200}" min="0" step="any"></div>
                <div class="field"><label>العرض (${u})</label><input type="number" data-d="w" inputmode="decimal" value="${isM ? 1 : 100}" min="0" step="any"></div>
                <div class="field"><label>الارتفاع (${u})</label><input type="number" data-d="h" inputmode="decimal" value="${isM ? 1 : 100}" min="0" step="any"></div>
              `;
            } else if (sh === "cyl_v") {
              dimsWrap.innerHTML = `
                <div class="field"><label>القطر الكامل (${u})</label><input type="number" data-d="dia" inputmode="decimal" value="${isM ? 1.15 : 115}" min="0" step="any"></div>
                <div class="field"><label>الارتفاع (${u})</label><input type="number" data-d="h" inputmode="decimal" value="${isM ? 1.5 : 150}" min="0" step="any"></div>
              `;
            } else {
              dimsWrap.innerHTML = `
                <div class="field"><label>القطر الكامل (${u})</label><input type="number" data-d="dia" inputmode="decimal" value="${isM ? 1.15 : 115}" min="0" step="any"></div>
                <div class="field"><label>طول الأسطوانة (${u})</label><input type="number" data-d="len" inputmode="decimal" value="${isM ? 2 : 200}" min="0" step="any"></div>
              `;
            }
            calc();
          }

          function calc() {
            const sh = shapeSel.value;
            const scaleToM = unitSel.value === "cm" ? 0.01 : 1;
            const pct = Math.max(0, Math.min(100, h.num('[data-f="fillPct"]', 0)));

            let totalM3 = 0;
            let curM3 = 0;

            if (sh === "rect") {
              const l = Math.max(0, h.num('[data-d="l"]')) * scaleToM;
              const w = Math.max(0, h.num('[data-d="w"]')) * scaleToM;
              const ht = Math.max(0, h.num('[data-d="h"]')) * scaleToM;
              totalM3 = l * w * ht;
              curM3 = totalM3 * (pct / 100);
            } else if (sh === "cyl_v") {
              const r = (Math.max(0, h.num('[data-d="dia"]')) * scaleToM) / 2;
              const ht = Math.max(0, h.num('[data-d="h"]')) * scaleToM;
              totalM3 = Math.PI * r * r * ht;
              curM3 = totalM3 * (pct / 100);
            } else {
              // أسطواني أفقي: حساب المساحة المقطعية الدائرية حسب ارتفاع مستوى الماء
              const r = (Math.max(0, h.num('[data-d="dia"]')) * scaleToM) / 2;
              const len = Math.max(0, h.num('[data-d="len"]')) * scaleToM;
              totalM3 = Math.PI * r * r * len;
              if (r > 0) {
                const waterH = 2 * r * (pct / 100);
                const clamped = Math.max(-1, Math.min(1, (r - waterH) / r));
                const segArea = r * r * Math.acos(clamped) - (r - waterH) * Math.sqrt(Math.max(0, 2 * r * waterH - waterH * waterH));
                curM3 = segArea * len;
              }
            }

            const totalL = totalM3 * 1000;
            const curL = curM3 * 1000;
            const remL = Math.max(0, totalL - curL);
            const realPct = totalL > 0 ? (curL / totalL) * 100 : 0;

            h.q('[data-out="fillLbl"]').textContent = `${h.fmt(pct, 0)}% ارتفاع`;
            h.q('[data-out="waterBar"]').style.height = `${pct}%`;
            h.q('[data-out="waterPct"]').textContent = `${h.fmt(realPct, 0)}%`;

            h.q('[data-out="totalLiters"]').textContent = `${h.fmt(totalL, 0)} لتر`;
            h.q('[data-out="totalM3"]').textContent = `${h.fmt(totalM3, 3)} م³`;
            h.q('[data-out="totalGal"]').textContent = `${h.fmt(totalL / 3.78541, 1)} غالون`;
            h.q('[data-out="curLiters"]').textContent = `${h.fmt(curL, 0)} لتر`;
            h.q('[data-out="remLiters"]').textContent = `${h.fmt(remL, 0)} لتر`;
            h.q('[data-out="waterWeight"]').textContent = `${h.fmt(curL, 0)} كغم`;
          }

          shapeSel.addEventListener("change", buildDims);
          unitSel.addEventListener("change", buildDims);
          dimsWrap.addEventListener("input", calc);
          h.on('[data-f="fillPct"]', "input", calc);
          buildDims();
        }
      },

      /* 36. حاسبة البطاريات والعاكس (الإنفرتر) */
      {
        id: "inverter-battery",
        title: "حاسبة البطاريات والعاكس (الإنفرتر)",
        shortTitle: "البطاريات والإنفرتر (العاكس)",
        subtitle: "احسب كم ساعة تعمل بطارياتك حسب حمل البيت بالأمبير أو الواط وزمن الشحن المتوقع",
        keywords: "بطارية انفرتر عاكس كهرباء منظومة طاقة شمسية امبير واط ساعات تشغيل شحن",
        html: `
          <div class="card">
            <div class="input-grid three-cols">
              <div class="field">
                <label>سعة البطارية الواحدة (Ah)</label>
                <input type="number" data-f="ah" inputmode="decimal" value="200" min="1">
              </div>
              <div class="field">
                <label>عدد البطاريات</label>
                <input type="number" data-f="count" inputmode="numeric" value="2" min="1" max="24">
              </div>
              <div class="field">
                <label>فولتية البطارية (V)</label>
                <select data-f="volt">
                  <option value="12" selected>12 فولت (قياسي)</option>
                  <option value="24">24 فولت</option>
                  <option value="48">48 فولت</option>
                </select>
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>نوع البطارية (عمق التفريغ الآمن DoD)</label>
                <select data-f="dod">
                  <option value="0.5">سائلة / عادية (50% تفريغ آمن)</option>
                  <option value="0.65" selected>أنبوبية / جيل AGM (65% تفريغ)</option>
                  <option value="0.85">ليثيوم LiFePO4 (85% تفريغ)</option>
                  <option value="0.95">ليثيوم عالي الأداء (95% تفريغ)</option>
                </select>
              </div>
              <div class="field">
                <label>كفاءة العاكس / الإنفرتر (%)</label>
                <input type="number" data-f="eff" inputmode="decimal" value="85" min="50" max="99">
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>الحمل الكهربائي للبيت</label>
                <div class="input-combo">
                  <input type="number" data-f="load" inputmode="decimal" value="3" min="0.1" step="0.1">
                  <select data-f="loadUnit">
                    <option value="amps" selected>أمبير (220V)</option>
                    <option value="watts">واط (W)</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>تيار الشاحن (أمبير DC) <span class="opt">لزمن الشحن</span></label>
                <input type="number" data-f="chgAmps" inputmode="decimal" value="30" min="1">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">مدة التشغيل المتوقعة (Backup Time)</span>
              <strong class="hero-value" data-out="runtime">4 ساعات و 1 دقيقة</strong>
              <div class="hero-sub-grid">
                <div><small>الطاقة الكلية للبطاريات</small><b data-out="totalWh">4,800 Wh</b></div>
                <div><small>الطاقة الفعلية القابلة للاستخدام</small><b data-out="usableWh">2,652 Wh</b></div>
                <div><small>الحمل بالواط / الأمبير</small><b data-out="loadInfo">660 W (3 A)</b></div>
                <div><small>الزمن التقريبي للشحن الكامل</small><b data-out="chgTime">—</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const ah = Math.max(1, h.num('[data-f="ah"]', 200));
            const count = Math.max(1, Math.round(h.num('[data-f="count"]', 1)));
            const volt = Math.max(1, h.num('[data-f="volt"]', 12));
            const dod = Math.max(0.1, Math.min(1, h.num('[data-f="dod"]', 0.65)));
            const eff = Math.max(50, Math.min(99, h.num('[data-f="eff"]', 85))) / 100;
            const loadVal = Math.max(0.01, h.num('[data-f="load"]', 1));
            const loadUnit = h.q('[data-f="loadUnit"]').value;
            const chgAmps = Math.max(1, h.num('[data-f="chgAmps"]', 20));

            const totalWh = ah * volt * count;
            const usableWh = totalWh * dod * eff;

            const loadWatts = loadUnit === "amps" ? loadVal * 220 : loadVal;
            const loadAmps = loadUnit === "amps" ? loadVal : loadVal / 220;

            const hours = loadWatts > 0 ? usableWh / loadWatts : 0;
            const hrsInt = Math.floor(hours);
            const minsInt = Math.round((hours - hrsInt) * 60);

            // تقدير زمن الشحن مع احتساب فاقد الشحن (~15%) على فولتية المنظومة
            const sysVolt = count >= 4 && volt === 12 ? 48 : count === 2 && volt === 12 ? 24 : volt;
            const chgWatts = chgAmps * sysVolt;
            const rechargeWh = totalWh * dod * 1.15;
            const chgHrs = chgWatts > 0 ? rechargeWh / chgWatts : 0;

            h.q('[data-out="runtime"]').textContent = `${hrsInt} ساعة و ${minsInt} دقيقة`;
            h.q('[data-out="totalWh"]').textContent = `${h.fmt(totalWh, 0)} Wh (${h.fmt(totalWh / 1000, 2)} kWh)`;
            h.q('[data-out="usableWh"]').textContent = `${h.fmt(usableWh, 0)} Wh`;
            h.q('[data-out="loadInfo"]').textContent = `${h.fmt(loadWatts, 0)} W (${h.fmt(loadAmps, 2)} A)`;
            h.q('[data-out="chgTime"]').textContent = `≈ ${h.fmt(chgHrs, 1)} ساعة (منظومة ${sysVolt}V)`;
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 37. حاسبة تبديل دهن وصيانة السيارة */
      {
        id: "car-oil-service",
        title: "حاسبة تبديل دهن وصيانة السيارة",
        shortTitle: "تبديل دهن وصيانة السيارة",
        subtitle: "احسب المسافة المتبقية وتاريخ التبديل القادم لدهن المحرك مع حفظ قراءتك على الجهاز",
        keywords: "سيارة دهن زيت محرك صيانة عداد كيلومتر تبديل سيرفس",
        html: `
          <div class="card">
            <div class="chip-presets">
              <span>نوع الدهن (المسافة الموصى بها):</span>
              <button type="button" class="preset-chip" data-int="3000">عادي (3,000 كم)</button>
              <button type="button" class="preset-chip" data-int="5000">نصف تخليقي (5,000 كم)</button>
              <button type="button" class="preset-chip" data-int="7500">تخليقي (7,500 كم)</button>
              <button type="button" class="preset-chip" data-int="10000">تخليقي كامل (10,000 كم)</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>قراءة العداد عند آخر تبديل (كم)</label>
                <input type="number" data-f="lastKm" inputmode="numeric" value="85000">
              </div>
              <div class="field">
                <label>مسافة التبديل المحددة (كم)</label>
                <input type="number" data-f="interval" inputmode="numeric" value="5000">
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>قراءة العداد الحالية الآن (كم)</label>
                <input type="number" data-f="curKm" inputmode="numeric" value="88200">
              </div>
              <div class="field">
                <label>متوسط مشيك اليومي (كم / يوم)</label>
                <input type="number" data-f="dailyKm" inputmode="decimal" value="45" min="1">
              </div>
            </div>

            <div class="tbx-meter-track">
              <div class="tbx-meter-fill" data-out="bar" style="width:64%;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted);margin-bottom:10px;">
              <span data-out="usedLbl">استهلكت 64%</span>
              <span data-out="nextOdoLbl">التبديل عند 90,000 كم</span>
            </div>

            <div class="hero-result-box" data-box="hero">
              <span class="hero-label" data-out="status">المتبقي حتى تبديل الدهن القادم</span>
              <strong class="hero-value" data-out="remKm">1,800 كم</strong>
              <div class="hero-sub-grid">
                <div><small>المسافة المقطوعة منذ التبديل</small><b data-out="driven">3,200 كم</b></div>
                <div><small>الأيام المتبقية تقريباً</small><b data-out="daysLeft">40 يوم</b></div>
                <div><small>التاريخ المتوقع للتبديل</small><b data-out="estDate">—</b></div>
                <div><small>تبديل القادم عند عداد</small><b data-out="nextOdo">90,000 كم</b></div>
              </div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="save">💾 حفظ القراءات بجهازي</button>
              <button type="button" class="tbx-btn tbx-btn-success" data-act="justChanged">✅ بدّلت الدهن اليوم!</button>
            </div>
          </div>
        `,
        init(root, h) {
          const saved = h.store.get("carOil", null);
          if (saved) {
            h.q('[data-f="lastKm"]').value = saved.lastKm ?? 85000;
            h.q('[data-f="interval"]').value = saved.interval ?? 5000;
            h.q('[data-f="curKm"]').value = saved.curKm ?? 88200;
            h.q('[data-f="dailyKm"]').value = saved.dailyKm ?? 45;
          }

          function calc() {
            const lastKm = Math.max(0, h.num('[data-f="lastKm"]'));
            const interval = Math.max(100, h.num('[data-f="interval"]', 5000));
            const curKm = Math.max(0, h.num('[data-f="curKm"]'));
            const dailyKm = Math.max(1, h.num('[data-f="dailyKm"]', 40));

            const nextOdo = lastKm + interval;
            const driven = Math.max(0, curKm - lastKm);
            const remKm = nextOdo - curKm;
            const pct = Math.min(100, Math.max(0, (driven / interval) * 100));

            const bar = h.q('[data-out="bar"]');
            bar.style.width = `${pct}%`;
            bar.style.background = remKm <= 0 ? "var(--red)" : pct >= 80 ? "var(--amber)" : "var(--green)";

            h.q('[data-out="usedLbl"]').textContent = `استهلكت ${h.fmt(pct, 0)}% من عمر الدهن`;
            h.q('[data-out="nextOdoLbl"]').textContent = `التبديل عند ${h.fmt(nextOdo, 0)} كم`;
            h.q('[data-out="driven"]').textContent = `${h.fmt(driven, 0)} كم`;
            h.q('[data-out="nextOdo"]').textContent = `${h.fmt(nextOdo, 0)} كم`;

            if (remKm <= 0) {
              h.q('[data-out="status"]').textContent = "⚠️ تجاوزت موعد تبديل الدهن!";
              h.q('[data-out="remKm"]').textContent = `متجاوز بـ ${h.fmt(Math.abs(remKm), 0)} كم`;
              h.q('[data-out="daysLeft"]').textContent = "بدّله فوراً";
              h.q('[data-out="estDate"]').textContent = "مستحق الآن";
            } else {
              const daysLeft = Math.ceil(remKm / dailyKm);
              const est = new Date(Date.now() + daysLeft * 86400000);
              const dateStr = new Intl.DateTimeFormat("ar-IQ", {
                year: "numeric",
                month: "short",
                day: "numeric"
              }).format(est);

              h.q('[data-out="status"]').textContent =
                pct >= 85 ? "🔔 اقترب موعد تبديل الدهن" : "المتبقي حتى تبديل الدهن القادم";
              h.q('[data-out="remKm"]').textContent = `${h.fmt(remKm, 0)} كم`;
              h.q('[data-out="daysLeft"]').textContent = `${h.fmt(daysLeft, 0)} يوم`;
              h.q('[data-out="estDate"]').textContent = dateStr;
            }
          }

          function persist() {
            h.store.set("carOil", {
              lastKm: h.num('[data-f="lastKm"]'),
              interval: h.num('[data-f="interval"]'),
              curKm: h.num('[data-f="curKm"]'),
              dailyKm: h.num('[data-f="dailyKm"]')
            });
          }

          h.on("input", "input", calc);

          h.qa("[data-int]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="interval"]').value = btn.dataset.int;
              calc();
            });
          });

          h.q('[data-act="save"]').addEventListener("click", () => {
            persist();
            h.toast("تم حفظ قراءات سيارتك على الجهاز 💾");
          });

          h.q('[data-act="justChanged"]').addEventListener("click", () => {
            const cur = h.num('[data-f="curKm"]');
            h.q('[data-f="lastKm"]').value = cur;
            persist();
            calc();
            h.toast("تم تحديث موعد التبديل الجديد بنجاح ✅");
          });

          calc();
        }
      },

      /* 38. محوّل مقاسات الملابس والأحذية */
      {
        id: "size-converter",
        title: "محوّل مقاسات الملابس والأحذية",
        shortTitle: "مقاسات الملابس والأحذية",
        subtitle: "حوّل بين المقاسات الأوروبية (EU)، الأمريكية (US)، البريطانية (UK)، وطول القدم بالسم",
        keywords: "مقاسات ملابس احذية حذاء شوز قياس اوروبي امريكي بريطاني eu us uk تسوق اونلاين",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="shoes-m">👟 أحذية رجالي</button>
            <button type="button" class="sub-tab" data-st="shoes-w">👠 أحذية نسائي</button>
            <button type="button" class="sub-tab" data-st="clothes">👕 ملابس</button>
          </div>

          <!-- أحذية رجالي -->
          <div class="card" data-sp="shoes-m">
            <div class="field">
              <label>اختر المقاس الأوروبي (EU) أو طول القدم (سم)</label>
              <select data-f="menSel"></select>
            </div>
            <div class="hero-result-box">
              <span class="hero-label">المقاس المقابل للأحذية الرجالية</span>
              <strong class="hero-value hero-sm" data-out="menHero">—</strong>
              <div class="hero-sub-grid">
                <div><small>الأوروبي (EU)</small><b data-out="menEu">—</b></div>
                <div><small>الأمريكي (US)</small><b data-out="menUs">—</b></div>
                <div><small>البريطاني (UK)</small><b data-out="menUk">—</b></div>
                <div><small>طول القدم (سم)</small><b data-out="menCm">—</b></div>
              </div>
            </div>
            <div class="tbx-table-wrap">
              <table class="tbx-table">
                <thead><tr><th>EU</th><th>US</th><th>UK</th><th>سم (CM)</th></tr></thead>
                <tbody data-tbl="men"></tbody>
              </table>
            </div>
          </div>

          <!-- أحذية نسائي -->
          <div class="card" data-sp="shoes-w" hidden>
            <div class="field">
              <label>اختر المقاس الأوروبي (EU) للأحذية النسائية</label>
              <select data-f="womSel"></select>
            </div>
            <div class="hero-result-box">
              <span class="hero-label">المقاس المقابل للأحذية النسائية</span>
              <strong class="hero-value hero-sm" data-out="womHero">—</strong>
              <div class="hero-sub-grid">
                <div><small>الأوروبي (EU)</small><b data-out="womEu">—</b></div>
                <div><small>الأمريكي (US)</small><b data-out="womUs">—</b></div>
                <div><small>البريطاني (UK)</small><b data-out="womUk">—</b></div>
                <div><small>طول القدم (سم)</small><b data-out="womCm">—</b></div>
              </div>
            </div>
            <div class="tbx-table-wrap">
              <table class="tbx-table">
                <thead><tr><th>EU</th><th>US</th><th>UK</th><th>سم (CM)</th></tr></thead>
                <tbody data-tbl="wom"></tbody>
              </table>
            </div>
          </div>

          <!-- ملابس -->
          <div class="card" data-sp="clothes" hidden>
            <div class="field">
              <label>اختر المقاس الدولي (S – 3XL)</label>
              <select data-f="cloSel"></select>
            </div>
            <div class="hero-result-box">
              <span class="hero-label">المقاس المقابل للملابس (قمصان / تيشيرت)</span>
              <strong class="hero-value hero-sm" data-out="cloHero">—</strong>
              <div class="hero-sub-grid">
                <div><small>المقاس الأوروبي (EU)</small><b data-out="cloEu">—</b></div>
                <div><small>الأمريكي/البريطاني (US/UK)</small><b data-out="cloUs">—</b></div>
                <div><small>محيط الصدر (سم)</small><b data-out="cloChest">—</b></div>
                <div><small>محيط الخصر (سم)</small><b data-out="cloWaist">—</b></div>
              </div>
            </div>
            <div class="tbx-table-wrap">
              <table class="tbx-table">
                <thead><tr><th>الدولي</th><th>EU</th><th>US/UK</th><th>الصدر (سم)</th></tr></thead>
                <tbody data-tbl="clo"></tbody>
              </table>
            </div>
          </div>
        `,
        init(root, h) {
          const MEN_SHOES = [
            { eu: 39, us: 6.5, uk: 6, cm: 24.5 },
            { eu: 40, us: 7, uk: 6.5, cm: 25.0 },
            { eu: 41, us: 8, uk: 7, cm: 26.0 },
            { eu: 42, us: 8.5, uk: 8, cm: 26.5 },
            { eu: 42.5, us: 9, uk: 8.5, cm: 27.0 },
            { eu: 43, us: 9.5, uk: 9, cm: 27.5 },
            { eu: 44, us: 10, uk: 9.5, cm: 28.0 },
            { eu: 44.5, us: 10.5, uk: 10, cm: 28.5 },
            { eu: 45, us: 11, uk: 10.5, cm: 29.0 },
            { eu: 46, us: 12, uk: 11.5, cm: 30.0 },
            { eu: 47, us: 13, uk: 12.5, cm: 31.0 }
          ];

          const WOM_SHOES = [
            { eu: 35, us: 5, uk: 2.5, cm: 22.0 },
            { eu: 36, us: 5.5, uk: 3, cm: 22.5 },
            { eu: 37, us: 6.5, uk: 4, cm: 23.5 },
            { eu: 38, us: 7.5, uk: 5, cm: 24.0 },
            { eu: 39, us: 8, uk: 5.5, cm: 24.5 },
            { eu: 40, us: 9, uk: 6.5, cm: 25.5 },
            { eu: 41, us: 9.5, uk: 7, cm: 26.0 },
            { eu: 42, us: 10.5, uk: 8, cm: 27.0 }
          ];

          const CLOTHES = [
            { intl: "XS", eu: "44", us: "34", chest: "86–91", waist: "71–76" },
            { intl: "S", eu: "46", us: "36", chest: "91–96", waist: "76–81" },
            { intl: "M", eu: "48–50", us: "38–40", chest: "96–101", waist: "81–86" },
            { intl: "L", eu: "52", us: "42", chest: "101–107", waist: "86–92" },
            { intl: "XL", eu: "54–56", us: "44–46", chest: "107–114", waist: "92–99" },
            { intl: "2XL", eu: "58", us: "48", chest: "114–122", waist: "99–107" },
            { intl: "3XL", eu: "60–62", us: "50–52", chest: "122–130", waist: "107–115" }
          ];

          function bindShoeTab(selKey, tblKey, outPrefix, data, defIdx) {
            const sel = h.q(`[data-f="${selKey}"]`);
            const tbody = h.q(`[data-tbl="${tblKey}"]`);
            sel.innerHTML = data
              .map((r, i) => `<option value="${i}">EU ${r.eu} — US ${r.us} — طول القدم ${r.cm} سم</option>`)
              .join("");
            sel.value = String(defIdx);

            function render() {
              const idx = Number(sel.value) || 0;
              const r = data[idx];
              h.q(`[data-out="${outPrefix}Hero"]`).textContent = `EU ${r.eu} = US ${r.us} = UK ${r.uk}`;
              h.q(`[data-out="${outPrefix}Eu"]`).textContent = String(r.eu);
              h.q(`[data-out="${outPrefix}Us"]`).textContent = String(r.us);
              h.q(`[data-out="${outPrefix}Uk"]`).textContent = String(r.uk);
              h.q(`[data-out="${outPrefix}Cm"]`).textContent = `${r.cm} سم`;

              tbody.innerHTML = data
                .map(
                  (item, i) => `
                  <tr class="${i === idx ? "is-active-row" : ""}">
                    <td>${item.eu}</td><td>${item.us}</td><td>${item.uk}</td><td>${item.cm}</td>
                  </tr>`
                )
                .join("");
            }

            sel.addEventListener("change", render);
            render();
          }

          bindShoeTab("menSel", "men", "men", MEN_SHOES, 5);
          bindShoeTab("womSel", "wom", "wom", WOM_SHOES, 3);

          const cloSel = h.q('[data-f="cloSel"]');
          const cloTbl = h.q('[data-tbl="clo"]');
          cloSel.innerHTML = CLOTHES.map((c, i) => `<option value="${i}">${c.intl} (EU ${c.eu} • صدر ${c.chest} سم)</option>`).join("");
          cloSel.value = "3"; // L افتراضياً

          function renderClothes() {
            const idx = Number(cloSel.value) || 0;
            const c = CLOTHES[idx];
            h.q('[data-out="cloHero"]').textContent = `${c.intl} • EU ${c.eu} • US ${c.us}`;
            h.q('[data-out="cloEu"]').textContent = c.eu;
            h.q('[data-out="cloUs"]').textContent = c.us;
            h.q('[data-out="cloChest"]').textContent = `${c.chest} سم`;
            h.q('[data-out="cloWaist"]').textContent = `${c.waist} سم`;

            cloTbl.innerHTML = CLOTHES.map(
              (item, i) => `
              <tr class="${i === idx ? "is-active-row" : ""}">
                <td>${item.intl}</td><td>${item.eu}</td><td>${item.us}</td><td>${item.chest}</td>
              </tr>`
            ).join("");
          }

          cloSel.addEventListener("change", renderClothes);
          renderClothes();
        }
      },

      /* 39. حاسبة مقياس الرسم والخرائط */
      {
        id: "map-scale",
        title: "حاسبة مقياس الرسم والخرائط",
        shortTitle: "مقياس الرسم والمخططات",
        subtitle: "حوّل القياسات بين المخططات الهندسية أو الخرائط والمسافات الحقيقية على الواقع",
        keywords: "مقياس رسم خريطة مخطط هندسة معماري بناء سانتيمتر متر كيلومتر 1:100",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="toReal">من المخطط ← للواقع</button>
            <button type="button" class="sub-tab" data-st="toMap">من الواقع ← للمخطط</button>
            <button type="button" class="sub-tab" data-st="findScale">إيجاد المقياس</button>
          </div>

          <div class="card" data-sp="toReal">
            <div class="chip-presets">
              <span>مقاييس شائعة:</span>
              <button type="button" class="preset-chip" data-sc1="50">1:50</button>
              <button type="button" class="preset-chip" data-sc1="100">1:100</button>
              <button type="button" class="preset-chip" data-sc1="200">1:200</button>
              <button type="button" class="preset-chip" data-sc1="500">1:500</button>
              <button type="button" class="preset-chip" data-sc1="50000">1:50,000</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>نسبة المقياس (1 إلى كم؟)</label>
                <input type="number" data-f="sc1" inputmode="numeric" value="100" min="1">
              </div>
              <div class="field">
                <label>الطول على المخطط / الخريطة</label>
                <div class="input-combo">
                  <input type="number" data-f="mapLen" inputmode="decimal" value="8.5" min="0" step="any">
                  <select data-f="mapUnit">
                    <option value="cm" selected>سم (cm)</option>
                    <option value="mm">ملم (mm)</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">المسافة الحقيقية على الواقع</span>
              <strong class="hero-value" data-out="realM">8.5 متر</strong>
              <div class="hero-sub-grid">
                <div><small>بالسنتيمتر</small><b data-out="realCm">850 سم</b></div>
                <div><small>بالكيلومتر</small><b data-out="realKm">0.0085 كم</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="toMap" hidden>
            <div class="input-grid">
              <div class="field">
                <label>نسبة المقياس (1 إلى كم؟)</label>
                <input type="number" data-f="sc2" inputmode="numeric" value="100" min="1">
              </div>
              <div class="field">
                <label>المسافة الحقيقية على الواقع</label>
                <div class="input-combo">
                  <input type="number" data-f="realIn" inputmode="decimal" value="12" min="0" step="any">
                  <select data-f="realInUnit">
                    <option value="m" selected>متر (m)</option>
                    <option value="km">كيلومتر (km)</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الطول المطلوب رسمه على المخطط</span>
              <strong class="hero-value" data-out="drawCm">12 سم</strong>
              <div class="hero-sub-grid">
                <div><small>بالمليمتر</small><b data-out="drawMm">120 ملم</b></div>
                <div><small>بالمتر</small><b data-out="drawM">0.12 م</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="findScale" hidden>
            <div class="input-grid">
              <div class="field">
                <label>الطول على الرسم (سم)</label>
                <input type="number" data-f="fsMap" inputmode="decimal" value="5" min="0.01" step="any">
              </div>
              <div class="field">
                <label>الطول الحقيقي على الواقع (متر)</label>
                <input type="number" data-f="fsReal" inputmode="decimal" value="10" min="0.01" step="any">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">مقياس الرسم الناتج</span>
              <strong class="hero-value" data-out="fsOut" dir="ltr">1 : 200</strong>
              <p class="hero-note" data-out="fsNote">كل 1 سم على المخطط يمثل 2 متر على الواقع</p>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            // 1. من المخطط للواقع
            const sc1 = Math.max(1, h.num('[data-f="sc1"]', 100));
            const mapLen = Math.max(0, h.num('[data-f="mapLen"]'));
            const mapCm = h.q('[data-f="mapUnit"]').value === "mm" ? mapLen / 10 : mapLen;
            const realCm = mapCm * sc1;
            const realM = realCm / 100;
            const realKm = realM / 1000;

            h.q('[data-out="realM"]').textContent = realKm >= 1 ? `${h.fmt(realKm, 3)} كم` : `${h.fmt(realM, 2)} متر`;
            h.q('[data-out="realCm"]').textContent = `${h.fmt(realCm, 1)} سم`;
            h.q('[data-out="realKm"]').textContent = `${h.fmt(realKm, 4)} كم`;

            // 2. من الواقع للمخطط
            const sc2 = Math.max(1, h.num('[data-f="sc2"]', 100));
            const realIn = Math.max(0, h.num('[data-f="realIn"]'));
            const realInCm = h.q('[data-f="realInUnit"]').value === "km" ? realIn * 100000 : realIn * 100;
            const drawCm = realInCm / sc2;

            h.q('[data-out="drawCm"]').textContent = `${h.fmt(drawCm, 2)} سم`;
            h.q('[data-out="drawMm"]').textContent = `${h.fmt(drawCm * 10, 1)} ملم`;
            h.q('[data-out="drawM"]').textContent = `${h.fmt(drawCm / 100, 4)} م`;

            // 3. إيجاد المقياس
            const fsMap = Math.max(0.0001, h.num('[data-f="fsMap"]', 1));
            const fsRealM = Math.max(0.0001, h.num('[data-f="fsReal"]', 1));
            const ratio = (fsRealM * 100) / fsMap;
            h.q('[data-out="fsOut"]').textContent = `1 : ${h.fmt(ratio, 0)}`;
            h.q('[data-out="fsNote"]').textContent = `كل 1 سم على المخطط يمثل ${h.fmt(ratio / 100, 2)} متر على الواقع`;
          }

          h.on("input, select", "input change", calc);
          h.qa("[data-sc1]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="sc1"]').value = btn.dataset.sc1;
              calc();
            });
          });
          calc();
        }
      }
    ]
  });
})();