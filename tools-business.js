/* =========================================================
   💼 قسم التجارة، السوق، والشحن (10 أدوات) — tools-business.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  // =========================================================
  // دوال التفقيط (تحويل الأرقام إلى كلمات بالعربية والإنجليزية)
  // =========================================================
  function numberToArabicWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return "صفر";
    if (n >= 1e15) return "الرقم كبير جداً للتفقيط";

    const ones = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
    const teens = [
      "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر",
      "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"
    ];
    const tens = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
    const hundreds = [
      "", "مائة", "مائتان", "ثلاثمائة", "أربعمائة",
      "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"
    ];

    const scales = [
      { s: "", d: "", p: "", a: "" },
      { s: "ألف", d: "ألفان", p: "آلاف", a: "ألف" },
      { s: "مليون", d: "مليونان", p: "ملايين", a: "مليون" },
      { s: "مليار", d: "ملياران", p: "مليارات", a: "مليار" },
      { s: "تريليون", d: "تريليونان", p: "تريليونات", a: "تريليون" }
    ];

    function chunkToAr(num) {
      const h = Math.floor(num / 100);
      const rem = num % 100;
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      const parts = [];

      if (h > 0) parts.push(hundreds[h]);
      if (rem > 0) {
        if (rem < 10) parts.push(ones[rem]);
        else if (rem < 20) parts.push(teens[rem - 10]);
        else {
          if (o > 0) parts.push(`${ones[o]} و${tens[t]}`);
          else parts.push(tens[t]);
        }
      }
      return parts.join(" و");
    }

    const chunks = [];
    let temp = n;
    while (temp > 0) {
      chunks.push(temp % 1000);
      temp = Math.floor(temp / 1000);
    }

    const result = [];
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i];
      if (c === 0) continue;
      const sc = scales[i];
      if (i === 0) {
        result.push(chunkToAr(c));
      } else if (c === 1) {
        result.push(sc.s);
      } else if (c === 2) {
        result.push(sc.d);
      } else if (c >= 3 && c <= 10) {
        result.push(`${chunkToAr(c)} ${sc.p}`);
      } else {
        result.push(`${chunkToAr(c)} ${sc.a}`);
      }
    }
    return result.join(" و");
  }

  function numberToEnglishWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return "Zero";
    if (n >= 1e15) return "Number too large";

    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const teens = [
      "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen",
      "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
    ];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const scales = ["", "Thousand", "Million", "Billion", "Trillion"];

    function chunkToEn(num) {
      const h = Math.floor(num / 100);
      const rem = num % 100;
      const parts = [];
      if (h > 0) parts.push(`${ones[h]} Hundred`);
      if (rem >= 20) {
        const t = Math.floor(rem / 10);
        const o = rem % 10;
        parts.push(o ? `${tens[t]}-${ones[o]}` : tens[t]);
      } else if (rem >= 10) {
        parts.push(teens[rem - 10]);
      } else if (rem > 0) {
        parts.push(ones[rem]);
      }
      return parts.join(" ");
    }

    const chunks = [];
    let temp = n;
    while (temp > 0) {
      chunks.push(temp % 1000);
      temp = Math.floor(temp / 1000);
    }

    const res = [];
    for (let i = chunks.length - 1; i >= 0; i--) {
      if (chunks[i] === 0) continue;
      res.push(scales[i] ? `${chunkToEn(chunks[i])} ${scales[i]}` : chunkToEn(chunks[i]));
    }
    return res.join(" ");
  }

  // =========================================================
  // تسجيل قسم التجارة، السوق، والشحن (10 أدوات)
  // =========================================================
  ToolboxEngine.registerGroup({
    id: "business",
    name: "التجارة والسوق والشحن",
    icon: "💼",
    tools: [
      /* 1. حاسبة حجم الشحن (CBM) والوزن الحجمي */
      {
        id: "cbm-shipping",
        title: "حاسبة حجم الشحن (CBM) والوزن الحجمي",
        shortTitle: "شحن CBM والوزن الحجمي",
        subtitle: "احسب الـ CBM، الوزن الحجمي الجوي والبحري، وتكلفة الشحن",
        keywords: "شحن cbm حجمي كرتون حاوية بحري جوي وزن استيراد صين",
        html: `
          <div class="card">
            <div class="input-grid three-cols">
              <div class="field">
                <label>الطول</label>
                <input type="number" data-f="l" inputmode="decimal" value="60">
              </div>
              <div class="field">
                <label>العرض</label>
                <input type="number" data-f="w" inputmode="decimal" value="40">
              </div>
              <div class="field">
                <label>الارتفاع</label>
                <input type="number" data-f="h" inputmode="decimal" value="50">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>وحدة القياس</label>
                <select data-f="unit">
                  <option value="cm" selected>سنتيمتر (cm)</option>
                  <option value="m">متر (m)</option>
                  <option value="in">إنش (in)</option>
                </select>
              </div>
              <div class="field">
                <label>عدد الكراتين</label>
                <input type="number" data-f="qty" inputmode="numeric" value="10" min="1">
              </div>
              <div class="field">
                <label>وزن الكرتون (كغم)</label>
                <input type="number" data-f="wt" inputmode="decimal" value="18">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>سعر الـ CBM ($)</label>
                <input type="number" data-f="seaRate" inputmode="decimal" value="160">
              </div>
              <div class="field">
                <label>سعر الكيلو جوي ($)</label>
                <input type="number" data-f="airRate" inputmode="decimal" value="6.5" step="0.1">
              </div>
              <div class="field">
                <label>معامل الحجمي الجوي</label>
                <select data-f="divisor">
                  <option value="5000" selected>÷ 5000 (السريع DHL/Express)</option>
                  <option value="6000">÷ 6000 (الشحن الجوي العام)</option>
                </select>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">إجمالي الحجم (Total CBM)</span>
              <strong class="hero-value" data-out="totalCbm">1.200 m³</strong>
              <div class="hero-sub-grid">
                <div><small>حجم الكرتون الواحد</small><b data-out="singleCbm">0.120 m³</b></div>
                <div><small>الوزن الفعلي الكلي</small><b data-out="totalWt">180 كغم</b></div>
                <div><small>الوزن الحجمي الجوي</small><b data-out="volWt">240 كغم</b></div>
                <div><small>الوزن المحتسب جوياً</small><b data-out="chargeWt">240 كغم</b></div>
                <div><small>تكلفة الشحن البحري</small><b data-out="seaCost">$192.00</b></div>
                <div><small>تكلفة الشحن الجوي</small><b data-out="airCost">$1,560.00</b></div>
              </div>
              <p class="hero-note" data-out="containerNote">—</p>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const l = Math.max(0, h.num('[data-f="l"]'));
            const w = Math.max(0, h.num('[data-f="w"]'));
            const ht = Math.max(0, h.num('[data-f="h"]'));
            const unit = h.q('[data-f="unit"]').value;
            const qty = Math.max(1, Math.round(h.num('[data-f="qty"]', 1)));
            const wt = Math.max(0, h.num('[data-f="wt"]'));
            const seaRate = Math.max(0, h.num('[data-f="seaRate"]'));
            const airRate = Math.max(0, h.num('[data-f="airRate"]'));
            const divisor = h.num('[data-f="divisor"]', 5000);

            const toCm = unit === "m" ? 100 : unit === "in" ? 2.54 : 1;
            const lCm = l * toCm;
            const wCm = w * toCm;
            const hCm = ht * toCm;

            const singleCbm = (lCm * wCm * hCm) / 1000000;
            const totalCbm = singleCbm * qty;
            const totalWt = wt * qty;
            const volWt = ((lCm * wCm * hCm) / divisor) * qty;
            const chargeWt = Math.max(totalWt, volWt);

            const seaCost = totalCbm * seaRate;
            const airCost = chargeWt * airRate;

            h.q('[data-out="totalCbm"]').textContent = `${h.fmt(totalCbm, 3)} m³`;
            h.q('[data-out="singleCbm"]').textContent = `${h.fmt(singleCbm, 4)} m³`;
            h.q('[data-out="totalWt"]').textContent = `${h.fmt(totalWt, 1)} كغم`;
            h.q('[data-out="volWt"]').textContent = `${h.fmt(volWt, 1)} كغم`;
            h.q('[data-out="chargeWt"]').textContent = `${h.fmt(chargeWt, 1)} كغم ${volWt > totalWt ? "(حجمي)" : "(فعلي)"}`;
            h.q('[data-out="seaCost"]').textContent = `$${h.fmt(seaCost, 2)}`;
            h.q('[data-out="airCost"]').textContent = `$${h.fmt(airCost, 2)}`;

            const pct20 = (totalCbm / 28) * 100;
            const pct40hq = (totalCbm / 68) * 100;
            h.q('[data-out="containerNote"]').textContent =
              `نسبة الإشغال التقريبية: ${h.fmt(pct20, 1)}% من حاوية 20 قدم (28 CBM) • ${h.fmt(pct40hq, 1)}% من حاوية 40HQ (68 CBM)`;
          }
          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 2. عدّاد النقود وجرد القاصة */
      {
        id: "cash-counter",
        title: "عدّاد النقود وجرد القاصة",
        shortTitle: "عدّاد النقود والجرد",
        subtitle: "احسب جرد الكاش بسرعة للفئات العراقية والدولار مع جمع الإجمالي",
        keywords: "عداد نقود فلوس قاصة جرد فئات دينار دولار 25 الف 50 الف",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="iqd">🇮🇶 الدينار العراقي</button>
            <button type="button" class="sub-tab" data-st="usd">🇺🇸 الدولار الأمريكي</button>
          </div>

          <div class="card" data-sp="iqd">
            <div class="tbx-denom-list" data-list="iqd"></div>
          </div>

          <div class="card" data-sp="usd" hidden>
            <div class="tbx-denom-list" data-list="usd"></div>
          </div>

          <div class="card">
            <div class="field">
              <label>سعر صرف الدولار لجمع الإجمالي الكلي (د.ع)</label>
              <input type="number" data-f="rate" inputmode="decimal" value="1500">
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الإجمالي الكلي (دينار + دولار محوّل)</span>
              <strong class="hero-value" data-out="grandIqd">0 د.ع</strong>
              <div class="hero-sub-grid">
                <div><small>مجموع الدينار العراقي</small><b data-out="iqdSum">0 د.ع</b></div>
                <div><small>مجموع الدولار الأمريكي</small><b data-out="usdSum">$0</b></div>
                <div><small>عدد أوراق الدينار</small><b data-out="iqdBills">0 ورقة</b></div>
                <div><small>عدد أوراق الدولار</small><b data-out="usdBills">0 ورقة</b></div>
              </div>
              <button type="button" class="tbx-copy-btn" data-act="copy">📋 نسخ تقرير الجرد</button>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-danger" data-act="reset">🗑️ تصفير كل الفئات</button>
            </div>
          </div>
        `,
        init(root, h) {
          const iqdDenoms = [50000, 25000, 10000, 5000, 1000, 500, 250];
          const usdDenoms = [100, 50, 20, 10, 5, 1];

          function buildList(listEl, denoms, prefix, suffix) {
            listEl.innerHTML = denoms
              .map(
                (d) => `
              <div class="tbx-denom-row">
                <span class="tbx-denom-badge">${prefix}${d.toLocaleString("en-US")}${suffix}</span>
                <input type="number" min="0" inputmode="numeric" placeholder="العدد" data-curr="${prefix ? "usd" : "iqd"}" data-denom="${d}">
                <span class="tbx-denom-sub" data-sub="${prefix ? "usd" : "iqd"}-${d}">0</span>
              </div>`
              )
              .join("");
          }

          buildList(h.q('[data-list="iqd"]'), iqdDenoms, "", " د.ع");
          buildList(h.q('[data-list="usd"]'), usdDenoms, "$", "");

          function calc() {
            let iqdSum = 0, iqdBills = 0;
            let usdSum = 0, usdBills = 0;

            h.qa("input[data-denom]").forEach((inp) => {
              const curr = inp.dataset.curr;
              const d = Number(inp.dataset.denom);
              const cnt = Math.max(0, Math.floor(h.num(inp)));
              const sub = cnt * d;
              const subEl = h.q(`[data-sub="${curr}-${d}"]`);
              if (subEl) subEl.textContent = curr === "usd" ? `$${h.fmt(sub, 0)}` : h.fmt(sub, 0);

              if (curr === "iqd") {
                iqdSum += sub;
                iqdBills += cnt;
              } else {
                usdSum += sub;
                usdBills += cnt;
              }
            });

            const rate = Math.max(1, h.num('[data-f="rate"]', 1500));
            const grandIqd = iqdSum + usdSum * rate;

            h.q('[data-out="iqdSum"]').textContent = h.fmtMoney(iqdSum);
            h.q('[data-out="usdSum"]').textContent = `$${h.fmt(usdSum, 0)}`;
            h.q('[data-out="iqdBills"]').textContent = `${h.fmt(iqdBills, 0)} ورقة`;
            h.q('[data-out="usdBills"]').textContent = `${h.fmt(usdBills, 0)} ورقة`;
            h.q('[data-out="grandIqd"]').textContent = h.fmtMoney(grandIqd);
          }

          h.on("input", "input", calc);

          h.q('[data-act="reset"]').addEventListener("click", () => {
            h.qa("input[data-denom]").forEach((i) => (i.value = ""));
            calc();
            h.toast("تم تصفير الجرد");
          });

          h.q('[data-act="copy"]').addEventListener("click", () => {
            const lines = ["تقرير جرد القاصة:"];
            h.qa("input[data-denom]").forEach((inp) => {
              const cnt = Math.floor(h.num(inp));
              if (cnt > 0) {
                const d = Number(inp.dataset.denom);
                const isUsd = inp.dataset.curr === "usd";
                lines.push(
                  isUsd
                    ? `$${d} × ${cnt} = $${(d * cnt).toLocaleString("en-US")}`
                    : `${d.toLocaleString("en-US")} د.ع × ${cnt} = ${(d * cnt).toLocaleString("en-US")} د.ع`
                );
              }
            });
            lines.push(`مجموع الدينار: ${h.q('[data-out="iqdSum"]').textContent}`);
            lines.push(`مجموع الدولار: ${h.q('[data-out="usdSum"]').textContent}`);
            lines.push(`الإجمالي الكلي: ${h.q('[data-out="grandIqd"]').textContent}`);
            h.copy(lines.join("\n"));
          });

          calc();
        }
      },

      /* 3. حاسبة الباقي السريع (المرجع للزبون) */
      {
        id: "change-calc",
        title: "حاسبة الباقي السريع (المرجع)",
        shortTitle: "حاسبة الباقي السريع",
        subtitle: "احسب الباقي للزبون مع اقتراح أفضل فئات ورقية لإرجاعها",
        keywords: "باقي مرجع كاشير زبون دفع فاتورة فكة",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>مبلغ الفاتورة (د.ع)</label>
                <input type="number" data-f="bill" inputmode="numeric" value="13250">
              </div>
              <div class="field">
                <label>المبلغ المستلم من الزبون (د.ع)</label>
                <input type="number" data-f="paid" inputmode="numeric" value="25000">
              </div>
            </div>

            <div class="chip-presets">
              <span>ورقة دفع سريعة:</span>
              <button type="button" class="preset-chip" data-pay="5000">5,000</button>
              <button type="button" class="preset-chip" data-pay="10000">10,000</button>
              <button type="button" class="preset-chip" data-pay="25000">25,000</button>
              <button type="button" class="preset-chip" data-pay="50000">50,000</button>
              <button type="button" class="preset-chip" data-pay="100000">100,000</button>
            </div>

            <div class="hero-result-box" data-box="hero">
              <span class="hero-label" data-out="label">الباقي الواجب إرجاعه للزبون</span>
              <strong class="hero-value" data-out="change">11,750 د.ع</strong>
              <p class="hero-note" data-out="note">—</p>
            </div>

            <div class="section-divider"><span>توزيع الفئات المقترح للإرجاع</span></div>
            <div class="tbx-kv-list" data-out="breakdown"></div>
          </div>
        `,
        init(root, h) {
          const denoms = [50000, 25000, 10000, 5000, 1000, 500, 250];

          function calc() {
            const bill = Math.max(0, h.num('[data-f="bill"]'));
            const paid = Math.max(0, h.num('[data-f="paid"]'));
            const diff = paid - bill;
            const listEl = h.q('[data-out="breakdown"]');

            if (diff < 0) {
              h.q('[data-out="label"]').textContent = "المبلغ المتبقي على الزبون (نقص)";
              h.q('[data-out="change"]').textContent = h.fmtMoney(Math.abs(diff));
              h.q('[data-out="note"]').textContent = "المبلغ المستلم أقل من قيمة الفاتورة.";
              listEl.innerHTML = `<div class="tbx-empty">لا يوجد باقي للإرجاع</div>`;
              return;
            }

            h.q('[data-out="label"]').textContent = "الباقي الواجب إرجاعه للزبون";
            h.q('[data-out="change"]').textContent = h.fmtMoney(diff);

            if (diff === 0) {
              h.q('[data-out="note"]').textContent = "تم تسديد المبلغ بالضبط بدون باقي ✅";
              listEl.innerHTML = `<div class="tbx-empty">لا يوجد باقي</div>`;
              return;
            }

            let rem = Math.round(diff);
            const rows = [];
            let totalNotes = 0;

            denoms.forEach((d) => {
              const cnt = Math.floor(rem / d);
              if (cnt > 0) {
                totalNotes += cnt;
                rem -= cnt * d;
                rows.push(`
                  <div class="tbx-kv-item">
                    <span>فئة ${d.toLocaleString("en-US")} د.ع</span>
                    <strong>× ${cnt} ورقة (${h.fmtMoney(cnt * d)})</strong>
                  </div>
                `);
              }
            });

            if (rem > 0) {
              rows.push(`
                <div class="tbx-kv-item">
                  <span>كسور أقل من 250 د.ع</span>
                  <strong>${rem} د.ع</strong>
                </div>
              `);
            }

            h.q('[data-out="note"]').textContent = `أقل عدد أوراق ممكن للإرجاع: ${totalNotes} ورقة نقدية`;
            listEl.innerHTML = rows.join("");
          }

          h.on("input", "input", calc);
          h.qa("[data-pay]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="paid"]').value = btn.dataset.pay;
              calc();
            });
          });
          calc();
        }
      },

      /* 4. حاسبة الجملة والمفرد (الكرتون والدرزن) */
      {
        id: "wholesale-retail",
        title: "حاسبة الجملة والمفرد (الكرتون والدرزن)",
        shortTitle: "الجملة والمفرد والكرتون",
        subtitle: "احسب تكلفة القطعة الواحدة وربح الكرتون الكامل من سعر الجملة",
        keywords: "جملة مفرد كرتون درزن قطعة اسواق محل بضاعة ربح",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>سعر شراء الكرتون / الباكيت (د.ع)</label>
                <input type="number" data-f="boxCost" inputmode="decimal" value="18000">
              </div>
              <div class="field">
                <label>عدد القطع داخل الكرتون</label>
                <input type="number" data-f="units" inputmode="numeric" value="24" min="1">
              </div>
            </div>

            <div class="chip-presets">
              <span>أعداد شائعة:</span>
              <button type="button" class="preset-chip" data-u="6">6 قطع</button>
              <button type="button" class="preset-chip" data-u="12">درزن (12)</button>
              <button type="button" class="preset-chip" data-u="24">24 قطعة</button>
              <button type="button" class="preset-chip" data-u="36">36 قطعة</button>
              <button type="button" class="preset-chip" data-u="48">48 قطعة</button>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>مصاريف إضافية للكرتون (نقل/تحميل)</label>
                <input type="number" data-f="extra" inputmode="decimal" value="0">
              </div>
              <div class="field">
                <label>سعر بيع القطعة بالمفرد (د.ع)</label>
                <input type="number" data-f="sell" inputmode="decimal" value="1000">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">تكلفة القطعة الواحدة عليك</span>
              <strong class="hero-value" data-out="unitCost">750 د.ع</strong>
              <div class="hero-sub-grid">
                <div><small>ربح القطعة الواحدة</small><b data-out="unitProfit">250 د.ع</b></div>
                <div><small>نسبة الربح</small><b data-out="profitPct">33.3%</b></div>
                <div><small>إجمالي بيع الكرتون</small><b data-out="boxRev">24,000 د.ع</b></div>
                <div><small>صافي ربح الكرتون</small><b data-out="boxProfit">6,000 د.ع</b></div>
                <div><small>سعر الدرزن (12 قطعة) تكلفة</small><b data-out="dozenCost">9,000 د.ع</b></div>
                <div><small>تسترجع رأس المال بعد بيع</small><b data-out="breakUnits">18 قطعة</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const boxCost = Math.max(0, h.num('[data-f="boxCost"]'));
            const extra = Math.max(0, h.num('[data-f="extra"]'));
            const units = Math.max(1, Math.round(h.num('[data-f="units"]', 1)));
            const sell = Math.max(0, h.num('[data-f="sell"]'));

            const totalCost = boxCost + extra;
            const unitCost = totalCost / units;
            const unitProfit = sell - unitCost;
            const boxRev = sell * units;
            const boxProfit = boxRev - totalCost;
            const pct = totalCost > 0 ? (boxProfit / totalCost) * 100 : 0;
            const breakUnits = sell > 0 ? Math.ceil(totalCost / sell) : 0;

            h.q('[data-out="unitCost"]').textContent = `${h.fmt(unitCost, 1)} د.ع`;
            h.q('[data-out="unitProfit"]').textContent = `${h.fmt(unitProfit, 1)} د.ع`;
            h.q('[data-out="profitPct"]').textContent = `${h.fmt(pct, 1)}%`;
            h.q('[data-out="boxRev"]').textContent = h.fmtMoney(boxRev);
            h.q('[data-out="boxProfit"]').textContent = h.fmtMoney(boxProfit);
            h.q('[data-out="dozenCost"]').textContent = h.fmtMoney(unitCost * 12);
            h.q('[data-out="breakUnits"]').textContent = sell > 0 ? `${breakUnits} قطعة` : "—";
          }

          h.on("input", "input", calc);
          h.qa("[data-u]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="units"]').value = btn.dataset.u;
              calc();
            });
          });
          calc();
        }
      },

      /* 5. حاسبة سعر الذهب والمصنعية */
      {
        id: "gold-calc",
        title: "حاسبة سعر الذهب والمصنعية",
        shortTitle: "سعر الذهب والمصنعية",
        subtitle: "احسب سعر الذهب حسب العيار والوزن (غرام أو مثقال) مع أجور الصياغة",
        keywords: "ذهب مثقال غرام عيار 21 24 18 صياغة مصنعية مجوهرات",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>عيار الذهب</label>
                <select data-f="karat">
                  <option value="24">عيار 24 (نقي 99.9%)</option>
                  <option value="22">عيار 22 (91.6%)</option>
                  <option value="21" selected>عيار 21 (87.5% — الأكثر تداولاً)</option>
                  <option value="18">عيار 18 (75%)</option>
                </select>
              </div>
              <div class="field">
                <label>إدخال السعر حسب</label>
                <select data-f="priceMode">
                  <option value="mithqal" selected>سعر المثقال (5 غرام)</option>
                  <option value="gram">سعر الغرام الواحد</option>
                </select>
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label data-lbl="price">سعر المثقال للعيار المختار (د.ع)</label>
                <input type="number" data-f="basePrice" inputmode="decimal" value="560000">
              </div>
              <div class="field">
                <label>الوزن المطلوب</label>
                <div class="input-combo">
                  <input type="number" data-f="weight" inputmode="decimal" value="12.5" step="0.1">
                  <select data-f="wUnit">
                    <option value="g" selected>غرام</option>
                    <option value="m">مثقال</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>أجور الصياغة / المصنعية (د.ع)</label>
                <input type="number" data-f="making" inputmode="decimal" value="15000">
              </div>
              <div class="field">
                <label>طريقة حساب الصياغة</label>
                <select data-f="makingMode">
                  <option value="perGram" selected>لكل غرام</option>
                  <option value="perMithqal">لكل مثقال</option>
                  <option value="fixed">مبلغ مقطوع للقطعة</option>
                </select>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">السعر النهائي للقطعة</span>
              <strong class="hero-value" data-out="total">1,587,500 د.ع</strong>
              <div class="hero-sub-grid">
                <div><small>قيمة الذهب الصافي (بدون صياغة)</small><b data-out="raw">1,400,000 د.ع</b></div>
                <div><small>إجمالي أجور الصياغة</small><b data-out="makingTotal">187,500 د.ع</b></div>
                <div><small>الوزن بالغرام والمثقال</small><b data-out="wtInfo">12.5 غ (2.5 مثقال)</b></div>
                <div><small>يعادل من الذهب الخالص 24K</small><b data-out="pure24">10.94 غرام</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const karat = h.num('[data-f="karat"]', 21);
            const priceMode = h.q('[data-f="priceMode"]').value;
            const basePrice = Math.max(0, h.num('[data-f="basePrice"]'));
            const weightVal = Math.max(0, h.num('[data-f="weight"]'));
            const wUnit = h.q('[data-f="wUnit"]').value;
            const making = Math.max(0, h.num('[data-f="making"]'));
            const makingMode = h.q('[data-f="makingMode"]').value;

            h.q('[data-lbl="price"]').textContent =
              priceMode === "mithqal"
                ? `سعر المثقال (5 غرام) لعيار ${karat} (د.ع)`
                : `سعر الغرام الواحد لعيار ${karat} (د.ع)`;

            const pricePerGram = priceMode === "mithqal" ? basePrice / 5 : basePrice;
            const grams = wUnit === "m" ? weightVal * 5 : weightVal;
            const mithqals = grams / 5;

            const raw = grams * pricePerGram;
            let makingTotal = making;
            if (makingMode === "perGram") makingTotal = making * grams;
            else if (makingMode === "perMithqal") makingTotal = making * mithqals;

            const total = raw + makingTotal;
            const pure24 = grams * (karat / 24);

            h.q('[data-out="total"]').textContent = h.fmtMoney(total);
            h.q('[data-out="raw"]').textContent = h.fmtMoney(raw);
            h.q('[data-out="makingTotal"]').textContent = h.fmtMoney(makingTotal);
            h.q('[data-out="wtInfo"]').textContent = `${h.fmt(grams, 2)} غ (${h.fmt(mithqals, 2)} مثقال)`;
            h.q('[data-out="pure24"]').textContent = `${h.fmt(pure24, 2)} غرام`;
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 6. حاسبة التفقيط (تحويل الرقم إلى كلمات) */
      {
        id: "num-to-words",
        title: "حاسبة التفقيط (الرقم إلى كلمات)",
        shortTitle: "التفقيط (أرقام لكلمات)",
        subtitle: "حوّل أي مبلغ رقمي إلى نص عربي وإنجليزي جاهز للوصولات والشيكات",
        keywords: "تفقيط كلمات رقم وصل شيك فاتورة كتابة عربي انجليزي",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>أدخل الرقم</label>
                <input type="text" data-f="num" inputmode="decimal" value="1250000" placeholder="مثلاً: 1250000">
              </div>
              <div class="field">
                <label>العملة المرافقة</label>
                <select data-f="curr">
                  <option value="iqd" selected>دينار عراقي</option>
                  <option value="usd">دولار أمريكي</option>
                  <option value="sar">ريال سعودي</option>
                  <option value="none">بدون عملة (رقم فقط)</option>
                </select>
              </div>
            </div>

            <div class="tbx-output-box">
              <label>التفقيط بالعربية</label>
              <div class="tbx-output-text" data-out="ar">—</div>
              <div class="tbx-actions">
                <button type="button" class="tbx-btn tbx-btn-sm tbx-btn-primary" data-copy="ar">📋 نسخ العربي</button>
              </div>
            </div>

            <div class="tbx-output-box">
              <label>التفقيط بالإنجليزية (English)</label>
              <div class="tbx-output-text tbx-mono" data-out="en">—</div>
              <div class="tbx-actions">
                <button type="button" class="tbx-btn tbx-btn-sm" data-copy="en">📋 نسخ الإنجليزي</button>
              </div>
            </div>

            <div class="tbx-kv-list">
              <div class="tbx-kv-item">
                <span>الرقم المنسّق بالفواصل</span>
                <strong data-out="formatted">1,250,000</strong>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const currLabels = {
            iqd: { ar: "دينار عراقي فقط لا غير", en: "Iraqi Dinars Only" },
            usd: { ar: "دولار أمريكي فقط لا غير", en: "US Dollars Only" },
            sar: { ar: "ريال سعودي فقط لا غير", en: "Saudi Riyals Only" },
            none: { ar: "", en: "" }
          };

          function calc() {
            const raw = h.normalizeDigits(h.q('[data-f="num"]').value);
            const val = parseFloat(raw);
            const cKey = h.q('[data-f="curr"]').value;
            const c = currLabels[cKey] || currLabels.none;

            if (!Number.isFinite(val)) {
              h.q('[data-out="ar"]').textContent = "يرجى إدخال رقم صحيح";
              h.q('[data-out="en"]').textContent = "Enter a valid number";
              h.q('[data-out="formatted"]').textContent = "—";
              return;
            }

            const negAr = val < 0 ? "سالب " : "";
            const negEn = val < 0 ? "Minus " : "";
            const intPart = Math.floor(Math.abs(val));
            const fracStr = raw.includes(".") ? raw.split(".")[1].slice(0, 2) : "";
            const fracVal = fracStr ? parseInt(fracStr.padEnd(2, "0"), 10) : 0;

            let arText = negAr + numberToArabicWords(intPart);
            let enText = negEn + numberToEnglishWords(intPart);

            if (cKey === "usd" && fracVal > 0) {
              arText += ` دولار أمريكي و${numberToArabicWords(fracVal)} سنتاً فقط لا غير`;
              enText += ` US Dollars and ${numberToEnglishWords(fracVal)} Cents Only`;
            } else {
              if (fracVal > 0 && cKey === "none") {
                arText += ` فاصلة ${numberToArabicWords(fracVal)}`;
                enText += ` Point ${numberToEnglishWords(fracVal)}`;
              }
              if (c.ar) arText += ` ${c.ar}`;
              if (c.en) enText += ` ${c.en}`;
            }

            h.q('[data-out="ar"]').textContent = arText;
            h.q('[data-out="en"]').textContent = enText;
            h.q('[data-out="formatted"]').textContent = h.fmt(val, 2);
          }

          h.on("input, select", "input change", calc);
          h.q('[data-copy="ar"]').addEventListener("click", () => h.copy(h.q('[data-out="ar"]').textContent));
          h.q('[data-copy="en"]').addEventListener("click", () => h.copy(h.q('[data-out="en"]').textContent));
          calc();
        }
      },

      /* 7. حاسبة الفائدة المركبة والادخار */
      {
        id: "compound-savings",
        title: "حاسبة الفائدة المركبة والادخار",
        shortTitle: "الادخار والفائدة المركبة",
        subtitle: "اعرف كم سينمو مبلغك مع الادخار الشهري والعائد المركّب عبر السنوات",
        keywords: "ادخار توفير استثمار فائدة مركبة عائد سنوات راس مال",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>المبلغ المبدئي</label>
                <input type="number" data-f="init" inputmode="decimal" value="1000000">
              </div>
              <div class="field">
                <label>الادخار الشهري المنتظم</label>
                <input type="number" data-f="monthly" inputmode="decimal" value="250000">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>العائد السنوي (%)</label>
                <input type="number" data-f="rate" inputmode="decimal" value="8" step="0.5">
              </div>
              <div class="field">
                <label>المدة (بالسنوات)</label>
                <input type="number" data-f="years" inputmode="numeric" value="5" min="1" max="60">
              </div>
              <div class="field">
                <label>التركيب</label>
                <select data-f="freq">
                  <option value="12" selected>شهري</option>
                  <option value="1">سنوي</option>
                </select>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الرصيد النهائي المتوقع</span>
              <strong class="hero-value" data-out="final">19,860,000</strong>
              <div class="hero-sub-grid">
                <div><small>مجموع ما أودعته بنفسك</small><b data-out="contrib">16,000,000</b></div>
                <div><small>الأرباح / العوائد المكتسبة</small><b data-out="earned">3,860,000</b></div>
                <div><small>نسبة نمو أموالك</small><b data-out="growth">+24.1%</b></div>
                <div><small>عدد أشهر الادخار</small><b data-out="months">60 شهر</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const P = Math.max(0, h.num('[data-f="init"]'));
            const PMT = Math.max(0, h.num('[data-f="monthly"]'));
            const annualRate = Math.max(0, h.num('[data-f="rate"]')) / 100;
            const years = Math.max(1, Math.min(80, h.num('[data-f="years"]', 1)));
            const freq = h.num('[data-f="freq"]', 12);

            const totalMonths = Math.round(years * 12);
            let balance = P;
            const monthlyRate = annualRate / 12;

            if (freq === 12) {
              for (let m = 0; m < totalMonths; m++) {
                balance = balance * (1 + monthlyRate) + PMT;
              }
            } else {
              for (let y = 0; y < years; y++) {
                balance += PMT * 12;
                balance *= 1 + annualRate;
              }
            }

            const totalContrib = P + PMT * totalMonths;
            const earned = Math.max(0, balance - totalContrib);
            const growth = totalContrib > 0 ? (earned / totalContrib) * 100 : 0;

            h.q('[data-out="final"]').textContent = h.fmt(Math.round(balance), 0);
            h.q('[data-out="contrib"]').textContent = h.fmt(Math.round(totalContrib), 0);
            h.q('[data-out="earned"]').textContent = h.fmt(Math.round(earned), 0);
            h.q('[data-out="growth"]').textContent = `+${h.fmt(growth, 1)}%`;
            h.q('[data-out="months"]').textContent = `${totalMonths} شهر`;
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 8. حاسبة نقطة التعادل (Break-Even) */
      {
        id: "break-even",
        title: "حاسبة نقطة التعادل (Break-Even)",
        shortTitle: "نقطة التعادل للمشاريع",
        subtitle: "اعرف كم قطعة يجب بيعها لتغطية مصاريفك الثابتة وبدء الربح الصافي",
        keywords: "نقطة تعادل مشروع تجارة مصاريف ثابتة ايجار مبيعات ربح",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>المصاريف الثابتة شهرياً (إيجار، رواتب، كهرباء)</label>
                <input type="number" data-f="fixed" inputmode="decimal" value="2000000">
              </div>
              <div class="field">
                <label>الربح المستهدف شهرياً <span class="opt">(اختياري)</span></label>
                <input type="number" data-f="target" inputmode="decimal" value="1000000">
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>تكلفة القطعة الواحدة (شراء/إنتاج)</label>
                <input type="number" data-f="varCost" inputmode="decimal" value="15000">
              </div>
              <div class="field">
                <label>سعر بيع القطعة الواحدة</label>
                <input type="number" data-f="price" inputmode="decimal" value="25000">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">القطع المطلوبة للوصول لنقطة التعادل (بدون خسارة)</span>
              <strong class="hero-value" data-out="beUnits">200 قطعة / شهر</strong>
              <div class="hero-sub-grid">
                <div><small>ربح المساهمة لكل قطعة</small><b data-out="margin">10,000 د.ع</b></div>
                <div><small>إيراد التعادل المطلوب</small><b data-out="beRev">5,000,000 د.ع</b></div>
                <div><small>المطلوب بيعه يومياً (÷30)</small><b data-out="beDaily">7 قطعة / يوم</b></div>
                <div><small>لتحقيق الربح المستهدف تحتاج</small><b data-out="targetUnits">300 قطعة / شهر</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const fixed = Math.max(0, h.num('[data-f="fixed"]'));
            const target = Math.max(0, h.num('[data-f="target"]'));
            const varCost = Math.max(0, h.num('[data-f="varCost"]'));
            const price = Math.max(0, h.num('[data-f="price"]'));
            const margin = price - varCost;

            h.q('[data-out="margin"]').textContent = h.fmtMoney(margin);

            if (margin <= 0) {
              h.q('[data-out="beUnits"]').textContent = "سعر البيع يجب أن يفوق التكلفة";
              h.q('[data-out="beRev"]').textContent = "—";
              h.q('[data-out="beDaily"]').textContent = "—";
              h.q('[data-out="targetUnits"]').textContent = "—";
              return;
            }

            const beUnits = Math.ceil(fixed / margin);
            const beRev = beUnits * price;
            const beDaily = Math.ceil(beUnits / 30);
            const targetUnits = Math.ceil((fixed + target) / margin);

            h.q('[data-out="beUnits"]').textContent = `${h.fmt(beUnits, 0)} قطعة / شهر`;
            h.q('[data-out="beRev"]').textContent = h.fmtMoney(beRev);
            h.q('[data-out="beDaily"]').textContent = `${h.fmt(beDaily, 0)} قطعة / يوم`;
            h.q('[data-out="targetUnits"]').textContent = `${h.fmt(targetUnits, 0)} قطعة / شهر`;
          }
          h.on("input", "input", calc);
          calc();
        }
      },

      /* 9. حاسبة الراتب والإضافي والغيابات */
      {
        id: "salary-calc",
        title: "حاسبة الراتب والإضافي والغيابات",
        shortTitle: "الراتب والإضافي والغياب",
        subtitle: "احسب صافي الراتب بعد إضافة ساعات الأوفرتايم وخصم الغيابات والسلف",
        keywords: "راتب معاش اضافي اوفرتايم غياب خصم مكافاة موظف يومية",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>الراتب الشهري الأساسي (د.ع)</label>
                <input type="number" data-f="base" inputmode="decimal" value="900000">
              </div>
              <div class="field">
                <label>أيام العمل الشهرية</label>
                <input type="number" data-f="days" inputmode="numeric" value="30" min="1" max="31">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>ساعات الدوام يومياً</label>
                <input type="number" data-f="hrs" inputmode="decimal" value="8" min="1">
              </div>
              <div class="field">
                <label>أيام الغياب</label>
                <input type="number" data-f="absent" inputmode="decimal" value="0" min="0">
              </div>
              <div class="field">
                <label>ساعات إضافي</label>
                <input type="number" data-f="otHrs" inputmode="decimal" value="6" min="0">
              </div>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>معامل الإضافي</label>
                <select data-f="otMult">
                  <option value="1">عادي (×1.0)</option>
                  <option value="1.25">×1.25</option>
                  <option value="1.5" selected>×1.5 (قياسي)</option>
                  <option value="2">×2.0 (عطل)</option>
                </select>
              </div>
              <div class="field">
                <label>مكافآت / حوافز</label>
                <input type="number" data-f="bonus" inputmode="decimal" value="0" min="0">
              </div>
              <div class="field">
                <label>استقطاعات / سلفة</label>
                <input type="number" data-f="deduct" inputmode="decimal" value="0" min="0">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">صافي الراتب المستحق</span>
              <strong class="hero-value" data-out="net">933,750 د.ع</strong>
              <div class="hero-sub-grid">
                <div><small>أجر اليوم الواحد</small><b data-out="dayRate">30,000 د.ع</b></div>
                <div><small>أجر الساعة الواحدة</small><b data-out="hrRate">3,750 د.ع</b></div>
                <div><small>مستحق الإضافي</small><b data-out="otPay">+33,750 د.ع</b></div>
                <div><small>خصم الغيابات</small><b data-out="absDeduct">0 د.ع</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const base = Math.max(0, h.num('[data-f="base"]'));
            const days = Math.max(1, h.num('[data-f="days"]', 30));
            const hrs = Math.max(1, h.num('[data-f="hrs"]', 8));
            const absent = Math.max(0, h.num('[data-f="absent"]'));
            const otHrs = Math.max(0, h.num('[data-f="otHrs"]'));
            const otMult = h.num('[data-f="otMult"]', 1.5);
            const bonus = Math.max(0, h.num('[data-f="bonus"]'));
            const deduct = Math.max(0, h.num('[data-f="deduct"]'));

            const dayRate = base / days;
            const hrRate = dayRate / hrs;
            const absDeduct = absent * dayRate;
            const otPay = otHrs * hrRate * otMult;
            const net = base - absDeduct + otPay + bonus - deduct;

            h.q('[data-out="net"]').textContent = h.fmtMoney(net);
            h.q('[data-out="dayRate"]').textContent = h.fmtMoney(dayRate);
            h.q('[data-out="hrRate"]').textContent = h.fmtMoney(hrRate);
            h.q('[data-out="otPay"]').textContent = `+${h.fmtMoney(otPay)}`;
            h.q('[data-out="absDeduct"]').textContent = absDeduct > 0 ? `−${h.fmtMoney(absDeduct)}` : "0 د.ع";
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 10. حاسبة الزكاة */
      {
        id: "zakat-calc",
        title: "حاسبة الزكاة",
        shortTitle: "حاسبة الزكاة (2.5%)",
        subtitle: "احسب نصاب الزكاة (85 غرام ذهب عيار 24) ومقدار الزكاة الواجبة",
        keywords: "زكاة نصاب مال ذهب تجارة اسلام 2.5 بالمية",
        html: `
          <div class="card">
            <div class="field">
              <label>سعر غرام الذهب عيار 24 اليوم لحساب النصاب (د.ع)</label>
              <input type="number" data-f="gold24" inputmode="decimal" value="128000">
            </div>

            <div class="input-grid">
              <div class="field">
                <label>النقد والمدخرات (كاش وبنك)</label>
                <input type="number" data-f="cash" inputmode="decimal" value="15000000">
              </div>
              <div class="field">
                <label>قيمة الذهب والفضة المدّخر</label>
                <input type="number" data-f="goldVal" inputmode="decimal" value="0">
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>قيمة البضاعة وعروض التجارة</label>
                <input type="number" data-f="goods" inputmode="decimal" value="0">
              </div>
              <div class="field">
                <label>الديون الحالة التي عليك (تُطرح)</label>
                <input type="number" data-f="debts" inputmode="decimal" value="0">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label" data-out="status">الزكاة واجبة (بلغ المال النصاب)</span>
              <strong class="hero-value" data-out="zakat">375,000 د.ع</strong>
              <div class="hero-sub-grid">
                <div><small>صافي الوعاء الزكوي</small><b data-out="wealth">15,000,000 د.ع</b></div>
                <div><small>قيمة النصاب (85 غرام 24K)</small><b data-out="nisab">10,880,000 د.ع</b></div>
              </div>
              <p class="hero-note">تُخرج الزكاة بنسبة 2.5% (ربع العُشر) إذا بلغ صافي المال النصاب وحال عليه الحول القمري.</p>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const gold24 = Math.max(0, h.num('[data-f="gold24"]'));
            const cash = Math.max(0, h.num('[data-f="cash"]'));
            const goldVal = Math.max(0, h.num('[data-f="goldVal"]'));
            const goods = Math.max(0, h.num('[data-f="goods"]'));
            const debts = Math.max(0, h.num('[data-f="debts"]'));

            const nisab = gold24 * 85;
            const wealth = Math.max(0, cash + goldVal + goods - debts);
            const isDue = wealth >= nisab && nisab > 0;
            const zakat = isDue ? wealth * 0.025 : 0;

            h.q('[data-out="nisab"]').textContent = h.fmtMoney(nisab);
            h.q('[data-out="wealth"]').textContent = h.fmtMoney(wealth);
            h.q('[data-out="zakat"]').textContent = h.fmtMoney(zakat);
            h.q('[data-out="status"]').textContent = isDue
              ? "✅ الزكاة واجبة (بلغ المال النصاب)"
              : "ℹ️ لا تجب الزكاة (المال أقل من النصاب)";
          }

          h.on("input", "input", calc);
          calc();
        }
      }
    ]
  });
})();