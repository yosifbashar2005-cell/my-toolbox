/* =========================================================
   📐 قسم الرياضيات والدراسة (8 أدوات) — tools-math.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  function lcm(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    if (a === 0 || b === 0) return 0;
    return Math.abs((a / gcd(a, b)) * b);
  }

  function getGradeLabel(avg) {
    if (avg >= 90) return { ar: "امتياز", gpa4: 4.0 };
    if (avg >= 80) return { ar: "جيد جداً", gpa4: 3.3 + ((avg - 80) / 10) * 0.7 };
    if (avg >= 70) return { ar: "جيد", gpa4: 2.7 + ((avg - 70) / 10) * 0.6 };
    if (avg >= 60) return { ar: "متوسط", gpa4: 2.0 + ((avg - 60) / 10) * 0.7 };
    if (avg >= 50) return { ar: "مقبول", gpa4: 1.0 + ((avg - 50) / 10) * 1.0 };
    return { ar: "راسب", gpa4: 0.0 };
  }

  ToolboxEngine.registerGroup({
    id: "math",
    name: "الرياضيات والدراسة",
    icon: "📐",
    tools: [
      /* 11. حاسبة المعدل التراكمي والفصلي (GPA) */
      {
        id: "gpa-calc",
        title: "حاسبة المعدل التراكمي والفصلي (GPA)",
        shortTitle: "المعدل التراكمي GPA",
        subtitle: "احسب معدلك المئوي ومعدلك من 4 مع دعم الوحدات والمعدل التراكمي السابق",
        keywords: "معدل gpa جامعة دراسة درجات وحدات كورس فصل تراكمي تقدير",
        html: `
          <div class="card">
            <div class="tbx-dynamic-list" data-list="courses"></div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="add">＋ إضافة مادة</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="reset">تصفير</button>
            </div>

            <div class="section-divider"><span>دمج مع المعدل التراكمي السابق (اختياري)</span></div>
            <div class="input-grid">
              <div class="field">
                <label>معدلك التراكمي السابق (%)</label>
                <input type="number" data-f="prevAvg" inputmode="decimal" placeholder="مثلاً: 78.5" min="0" max="100">
              </div>
              <div class="field">
                <label>عدد الوحدات السابقة المنجزة</label>
                <input type="number" data-f="prevUnits" inputmode="decimal" placeholder="مثلاً: 60" min="0">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">المعدل الفصلي (الحالي)</span>
              <strong class="hero-value" data-out="semAvg">85.33%</strong>
              <div class="hero-sub-grid">
                <div><small>التقدير الفصلي</small><b data-out="semGrade">جيد جداً</b></div>
                <div><small>المكافئ من 4.0 (تقريبي)</small><b data-out="semGpa4">3.67 / 4.0</b></div>
                <div><small>مجموع الوحدات الحالية</small><b data-out="semUnits">12 وحدة</b></div>
                <div><small>المعدل التراكمي الجديد</small><b data-out="cumAvg">—</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const listEl = h.q('[data-list="courses"]');
          let courses = [
            { name: "المادة 1", score: 88, units: 3 },
            { name: "المادة 2", score: 82, units: 3 },
            { name: "المادة 3", score: 90, units: 3 },
            { name: "المادة 4", score: 81, units: 3 }
          ];

          function renderRows() {
            listEl.innerHTML = courses
              .map(
                (c, i) => `
              <div class="tbx-row-item" data-idx="${i}">
                <input type="text" data-c="name" value="${h.escape(c.name)}" placeholder="اسم المادة">
                <input type="number" data-c="score" inputmode="decimal" value="${c.score}" min="0" max="100" placeholder="الدرجة">
                <input type="number" data-c="units" inputmode="decimal" value="${c.units}" min="0.5" step="0.5" placeholder="الوحدات">
                <button type="button" class="tbx-del-btn" data-del="${i}" title="حذف">✕</button>
              </div>`
              )
              .join("");
            calc();
          }

          function calc() {
            let weightedSum = 0;
            let totalUnits = 0;

            courses.forEach((c) => {
              const s = Math.max(0, Math.min(100, Number(c.score) || 0));
              const u = Math.max(0, Number(c.units) || 0);
              weightedSum += s * u;
              totalUnits += u;
            });

            const semAvg = totalUnits > 0 ? weightedSum / totalUnits : 0;
            const grade = getGradeLabel(semAvg);

            h.q('[data-out="semAvg"]').textContent = `${h.fmt(semAvg, 2)}%`;
            h.q('[data-out="semGrade"]').textContent = grade.ar;
            h.q('[data-out="semGpa4"]').textContent = `${h.fmt(grade.gpa4, 2)} / 4.0`;
            h.q('[data-out="semUnits"]').textContent = `${h.fmt(totalUnits, 1)} وحدة`;

            const prevAvg = h.num('[data-f="prevAvg"]', -1);
            const prevUnits = h.num('[data-f="prevUnits"]', 0);
            if (prevAvg >= 0 && prevUnits > 0 && totalUnits > 0) {
              const cum = (prevAvg * prevUnits + weightedSum) / (prevUnits + totalUnits);
              const cumGrade = getGradeLabel(cum);
              h.q('[data-out="cumAvg"]').textContent = `${h.fmt(cum, 2)}% (${cumGrade.ar})`;
            } else {
              h.q('[data-out="cumAvg"]').textContent = "أدخل السابق للدمج";
            }
          }

          listEl.addEventListener("input", (e) => {
            const row = e.target.closest("[data-idx]");
            if (!row) return;
            const idx = Number(row.dataset.idx);
            const field = e.target.dataset.c;
            if (!courses[idx] || !field) return;
            courses[idx][field] = field === "name" ? e.target.value : h.num(e.target, 0);
            calc();
          });

          listEl.addEventListener("click", (e) => {
            const del = e.target.closest("[data-del]");
            if (!del) return;
            if (courses.length <= 1) {
              h.toast("يجب بقاء مادة واحدة على الأقل");
              return;
            }
            courses.splice(Number(del.dataset.del), 1);
            renderRows();
          });

          h.q('[data-act="add"]').addEventListener("click", () => {
            courses.push({ name: `المادة ${courses.length + 1}`, score: 75, units: 3 });
            renderRows();
          });

          h.q('[data-act="reset"]').addEventListener("click", () => {
            courses = [
              { name: "المادة 1", score: 0, units: 3 },
              { name: "المادة 2", score: 0, units: 3 }
            ];
            h.q('[data-f="prevAvg"]').value = "";
            h.q('[data-f="prevUnits"]').value = "";
            renderRows();
          });

          h.on('[data-f="prevAvg"], [data-f="prevUnits"]', "input", calc);
          renderRows();
        }
      },

      /* 12. حاسبة الدرجة المطلوبة للنجاح (السعي والفاينل) */
      {
        id: "final-grade",
        title: "حاسبة الدرجة المطلوبة (السعي والفاينل)",
        shortTitle: "السعي ودرجة الفاينل",
        subtitle: "اعرف كم درجة تحتاج في الامتحان النهائي للنجاح أو لتحقيق تقدير أعلى",
        keywords: "سعي فاينل نجاح درجة امتحان نهائي جامعة طالب",
        html: `
          <div class="card">
            <div class="chip-presets">
              <span>نظام التوزيع:</span>
              <button type="button" class="preset-chip" data-split="40">40 سعي / 60 فاينل</button>
              <button type="button" class="preset-chip" data-split="50">50 سعي / 50 فاينل</button>
              <button type="button" class="preset-chip" data-split="30">30 سعي / 70 فاينل</button>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>سعيك الحالي</label>
                <input type="number" data-f="cur" inputmode="decimal" value="28" min="0">
              </div>
              <div class="field">
                <label>السعي من كم؟</label>
                <input type="number" data-f="maxCur" inputmode="decimal" value="40" min="1" max="99">
              </div>
              <div class="field">
                <label>المجموع المستهدف (من 100)</label>
                <input type="number" data-f="target" inputmode="decimal" value="50" min="1" max="100">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الدرجة المطلوبة في الامتحان النهائي</span>
              <strong class="hero-value" data-out="needed">22 من 60</strong>
              <div class="hero-sub-grid">
                <div><small>نسبة الإجابة المطلوبة بالفاينل</small><b data-out="pctNeeded">36.7%</b></div>
                <div><small>أعلى مجموع ممكن تصل له</small><b data-out="maxPossible">88 / 100</b></div>
              </div>
              <p class="hero-note" data-out="verdict">—</p>
            </div>

            <div class="section-divider"><span>جدول الدرجات المطلوبة لكل تقدير</span></div>
            <div class="tbx-table-wrap">
              <table class="tbx-table">
                <thead>
                  <tr>
                    <th>التقدير</th>
                    <th>المجموع</th>
                    <th>المطلوب بالفاينل</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody data-out="table"></tbody>
              </table>
            </div>
          </div>
        `,
        init(root, h) {
          const tiers = [
            { name: "مقبول (نجاح)", total: 50 },
            { name: "متوسط", total: 60 },
            { name: "جيد", total: 70 },
            { name: "جيد جداً", total: 80 },
            { name: "امتياز", total: 90 }
          ];

          function calc() {
            const maxCur = Math.max(1, Math.min(99, h.num('[data-f="maxCur"]', 40)));
            const cur = Math.max(0, Math.min(maxCur, h.num('[data-f="cur"]', 0)));
            const target = Math.max(1, Math.min(100, h.num('[data-f="target"]', 50)));
            const maxFinal = 100 - maxCur;
            const needed = target - cur;
            const maxPossible = cur + maxFinal;

            if (needed <= 0) {
              h.q('[data-out="needed"]').textContent = `0 من ${h.fmt(maxFinal, 0)} (محقق سلفاً!)`;
              h.q('[data-out="pctNeeded"]').textContent = "0%";
              h.q('[data-out="verdict"]').textContent = "سعيك الحالي وحده يغطي الدرجة المستهدفة 🎉";
            } else if (needed > maxFinal) {
              h.q('[data-out="needed"]').textContent = `${h.fmt(needed, 1)} من ${h.fmt(maxFinal, 0)}`;
              h.q('[data-out="pctNeeded"]').textContent = "أكثر من 100%";
              h.q('[data-out="verdict"]').textContent = `غير ممكن حسابياً؛ أقصى مجموع يمكن الوصول له هو ${h.fmt(maxPossible, 1)} من 100.`;
            } else {
              const pct = (needed / maxFinal) * 100;
              h.q('[data-out="needed"]').textContent = `${h.fmt(needed, 1)} من ${h.fmt(maxFinal, 0)}`;
              h.q('[data-out="pctNeeded"]').textContent = `${h.fmt(pct, 1)}%`;
              h.q('[data-out="verdict"]').textContent =
                pct <= 45
                  ? "ممكن جداً وبأريحية ممتازة ✅"
                  : pct <= 75
                  ? "يتطلب دراسة جيدة وتركيزاً 💪"
                  : "تحدٍّ صعب لكنه ممكن بالتحضير القوي 🔥";
            }

            h.q('[data-out="maxPossible"]').textContent = `${h.fmt(maxPossible, 1)} / 100`;

            h.q('[data-out="table"]').innerHTML = tiers
              .map((t) => {
                const req = t.total - cur;
                const status =
                  req <= 0
                    ? "✅ محقق"
                    : req > maxFinal
                    ? "❌ مستحيل"
                    : `${h.fmt((req / maxFinal) * 100, 0)}%`;
                const reqText = req <= 0 ? "0" : `${h.fmt(req, 1)} / ${h.fmt(maxFinal, 0)}`;
                return `
                  <tr class="${t.total === target ? "is-active-row" : ""}">
                    <td>${t.name}</td>
                    <td>${t.total}</td>
                    <td>${reqText}</td>
                    <td>${status}</td>
                  </tr>`;
              })
              .join("");
          }

          h.on("input", "input", calc);
          h.qa("[data-split]").forEach((btn) => {
            btn.addEventListener("click", () => {
              h.q('[data-f="maxCur"]').value = btn.dataset.split;
              calc();
            });
          });
          calc();
        }
      },

      /* 13. حلّال المعادلات (الدرجة الأولى والثانية) */
      {
        id: "equation-solver",
        title: "حلّال المعادلات (الأولى والثانية)",
        shortTitle: "حلّال المعادلات التربيعية",
        subtitle: "يحل المعادلات الخطية والتربيعية مع عرض المميز وخطوات الحل كاملة",
        keywords: "معادلة تربيعية خطية دستور مميز جذور جبر x2 حل",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="quad">الدرجة الثانية (ax² + bx + c = 0)</button>
            <button type="button" class="sub-tab" data-st="lin">الدرجة الأولى (ax + b = 0)</button>
          </div>

          <div class="card" data-sp="quad">
            <div class="input-grid three-cols">
              <div class="field">
                <label>معامل a (أمام x²)</label>
                <input type="number" data-f="qa" inputmode="decimal" value="1" step="any">
              </div>
              <div class="field">
                <label>معامل b (أمام x)</label>
                <input type="number" data-f="qb" inputmode="decimal" value="-5" step="any">
              </div>
              <div class="field">
                <label>الحد المطلق c</label>
                <input type="number" data-f="qc" inputmode="decimal" value="6" step="any">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label" data-out="qEq" dir="ltr">1x² − 5x + 6 = 0</span>
              <strong class="hero-value hero-sm" data-out="qRoots" dir="ltr">x₁ = 3  ,  x₂ = 2</strong>
              <div class="hero-sub-grid">
                <div><small>قيمة المميز (Δ = b² − 4ac)</small><b data-out="qDisc">1</b></div>
                <div><small>نوع الجذور</small><b data-out="qType">جذران حقيقيان مختلفان</b></div>
                <div><small>رأس القطع المكافئ (Vertex)</small><b data-out="qVertex" dir="ltr">(2.5, -0.25)</b></div>
                <div><small>مجموع / ضرب الجذرين</small><b data-out="qSumProd" dir="ltr">5 / 6</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="lin" hidden>
            <div class="input-grid">
              <div class="field">
                <label>معامل a (أمام x)</label>
                <input type="number" data-f="la" inputmode="decimal" value="4" step="any">
              </div>
              <div class="field">
                <label>الحد المطلق b</label>
                <input type="number" data-f="lb" inputmode="decimal" value="-12" step="any">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label" data-out="lEq" dir="ltr">4x − 12 = 0</span>
              <strong class="hero-value" data-out="lRoot" dir="ltr">x = 3</strong>
              <p class="hero-note" data-out="lStep">x = −b ÷ a</p>
            </div>
          </div>
        `,
        init(root, h) {
          function signedTerm(v, suffix, isFirst = false) {
            if (isFirst) return `${h.fmt(v, 3)}${suffix}`;
            return v >= 0 ? ` + ${h.fmt(v, 3)}${suffix}` : ` − ${h.fmt(Math.abs(v), 3)}${suffix}`;
          }

          function calc() {
            // التربيعية
            const a = h.num('[data-f="qa"]', 0);
            const b = h.num('[data-f="qb"]', 0);
            const c = h.num('[data-f="qc"]', 0);

            h.q('[data-out="qEq"]').textContent = `${signedTerm(a, "x²", true)}${signedTerm(b, "x")}${signedTerm(c, "")} = 0`;

            if (a === 0) {
              h.q('[data-out="qDisc"]').textContent = "—";
              h.q('[data-out="qVertex"]').textContent = "—";
              h.q('[data-out="qSumProd"]').textContent = "—";
              if (b === 0) {
                h.q('[data-out="qType"]').textContent = c === 0 ? "عدد لا نهائي من الحلول" : "لا يوجد حل";
                h.q('[data-out="qRoots"]').textContent = c === 0 ? "كل الأعداد الحقيقية" : "مستحيلة الحل";
              } else {
                h.q('[data-out="qType"]').textContent = "معادلة خطية (a = 0)";
                h.q('[data-out="qRoots"]').textContent = `x = ${h.fmt(-c / b, 4)}`;
              }
            } else {
              const disc = b * b - 4 * a * c;
              const vx = -b / (2 * a);
              const vy = a * vx * vx + b * vx + c;

              h.q('[data-out="qDisc"]').textContent = h.fmt(disc, 4);
              h.q('[data-out="qVertex"]').textContent = `(${h.fmt(vx, 3)}, ${h.fmt(vy, 3)})`;
              h.q('[data-out="qSumProd"]').textContent = `${h.fmt(-b / a, 3)} / ${h.fmt(c / a, 3)}`;

              if (disc > 0) {
                const sq = Math.sqrt(disc);
                const x1 = (-b + sq) / (2 * a);
                const x2 = (-b - sq) / (2 * a);
                h.q('[data-out="qType"]').textContent = "جذران حقيقيان مختلفان";
                h.q('[data-out="qRoots"]').textContent = `x₁ = ${h.fmt(x1, 4)}  ,  x₂ = ${h.fmt(x2, 4)}`;
              } else if (disc === 0) {
                const x = -b / (2 * a);
                h.q('[data-out="qType"]').textContent = "جذر حقيقي واحد (مكرر)";
                h.q('[data-out="qRoots"]').textContent = `x₁ = x₂ = ${h.fmt(x, 4)}`;
              } else {
                const real = -b / (2 * a);
                const imag = Math.sqrt(-disc) / (2 * Math.abs(a));
                h.q('[data-out="qType"]').textContent = "جذران مركبان (تخيليان)";
                h.q('[data-out="qRoots"]').textContent = `${h.fmt(real, 3)} ± ${h.fmt(imag, 3)}i`;
              }
            }

            // الخطية
            const la = h.num('[data-f="la"]', 0);
            const lb = h.num('[data-f="lb"]', 0);
            h.q('[data-out="lEq"]').textContent = `${signedTerm(la, "x", true)}${signedTerm(lb, "")} = 0`;
            if (la === 0) {
              h.q('[data-out="lRoot"]').textContent = lb === 0 ? "حلول لا نهائية" : "لا يوجد حل";
              h.q('[data-out="lStep"]').textContent = "معامل x يساوي صفراً";
            } else {
              const x = -lb / la;
              h.q('[data-out="lRoot"]').textContent = `x = ${h.fmt(x, 4)}`;
              h.q('[data-out="lStep"]').textContent = `x = (${h.fmt(-lb, 3)}) ÷ (${h.fmt(la, 3)}) = ${h.fmt(x, 4)}`;
            }
          }

          h.on("input", "input", calc);
          calc();
        }
      },

      /* 14. حاسبة الإحصاء السريع */
      {
        id: "stats-calc",
        title: "حاسبة الإحصاء السريع",
        shortTitle: "الإحصاء والانحراف المعياري",
        subtitle: "أدخل مجموعة أرقام لحساب المتوسط، الوسيط، المنوال، المدى، والانحراف المعياري",
        keywords: "احصاء متوسط وسيط منوال مدى انحراف معياري تباين ارقام بيانات",
        html: `
          <div class="card">
            <div class="field">
              <label>أدخل الأرقام (افصل بينها بمسافة أو فاصلة أو سطر جديد)</label>
              <textarea class="tbx-textarea" data-f="nums" dir="ltr">12, 15, 18, 22, 15, 30, 25, 18, 15</textarea>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">المتوسط الحسابي (Mean)</span>
              <strong class="hero-value" data-out="mean">18.89</strong>
              <div class="hero-sub-grid">
                <div><small>الوسيط (Median)</small><b data-out="median">18</b></div>
                <div><small>المنوال (Mode)</small><b data-out="mode">15</b></div>
                <div><small>المجموع / العدد</small><b data-out="sumCnt">170 (9 أرقام)</b></div>
                <div><small>المدى (أكبر − أصغر)</small><b data-out="range">18</b></div>
              </div>
            </div>

            <div class="tbx-stat-grid">
              <div class="tbx-stat-box"><small>أصغر قيمة (Min)</small><strong data-out="min">12</strong></div>
              <div class="tbx-stat-box"><small>أكبر قيمة (Max)</small><strong data-out="max">30</strong></div>
              <div class="tbx-stat-box"><small>التباين (مجتمع)</small><strong data-out="varPop">31.21</strong></div>
              <div class="tbx-stat-box"><small>انحراف معياري (مجتمع σ)</small><strong data-out="sdPop">5.59</strong></div>
              <div class="tbx-stat-box"><small>انحراف معياري (عينة s)</small><strong data-out="sdSamp">5.93</strong></div>
              <div class="tbx-stat-box"><small>التباين (عينة)</small><strong data-out="varSamp">35.11</strong></div>
            </div>

            <div class="tbx-output-box">
              <label>الأرقام مرتبة تصاعدياً</label>
              <div class="tbx-output-text tbx-mono" data-out="sorted">—</div>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const raw = h.normalizeDigits(h.q('[data-f="nums"]').value);
            const arr = raw
              .split(/[\s,;،؛\n]+/)
              .map((s) => parseFloat(s))
              .filter((v) => Number.isFinite(v));

            if (!arr.length) {
              ["mean", "median", "mode", "sumCnt", "range", "min", "max", "varPop", "sdPop", "sdSamp", "varSamp", "sorted"].forEach(
                (k) => (h.q(`[data-out="${k}"]`).textContent = "—")
              );
              return;
            }

            const n = arr.length;
            const sorted = [...arr].sort((a, b) => a - b);
            const sum = arr.reduce((a, b) => a + b, 0);
            const mean = sum / n;
            const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

            // المنوال
            const freq = new Map();
            let maxF = 0;
            arr.forEach((v) => {
              const f = (freq.get(v) || 0) + 1;
              freq.set(v, f);
              if (f > maxF) maxF = f;
            });
            const modes = [...freq.entries()].filter(([, f]) => f === maxF).map(([v]) => h.fmt(v, 3));
            const modeText = maxF <= 1 ? "لا يوجد تكرار" : `${modes.join(" , ")} (${maxF}×)`;

            const min = sorted[0];
            const max = sorted[n - 1];
            const range = max - min;

            const sqDiff = arr.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
            const varPop = sqDiff / n;
            const sdPop = Math.sqrt(varPop);
            const varSamp = n > 1 ? sqDiff / (n - 1) : 0;
            const sdSamp = Math.sqrt(varSamp);

            h.q('[data-out="mean"]').textContent = h.fmt(mean, 4);
            h.q('[data-out="median"]').textContent = h.fmt(median, 4);
            h.q('[data-out="mode"]').textContent = modeText;
            h.q('[data-out="sumCnt"]').textContent = `${h.fmt(sum, 2)} (${n} رقم)`;
            h.q('[data-out="range"]').textContent = h.fmt(range, 3);
            h.q('[data-out="min"]').textContent = h.fmt(min, 3);
            h.q('[data-out="max"]').textContent = h.fmt(max, 3);
            h.q('[data-out="varPop"]').textContent = h.fmt(varPop, 3);
            h.q('[data-out="sdPop"]').textContent = h.fmt(sdPop, 3);
            h.q('[data-out="varSamp"]').textContent = n > 1 ? h.fmt(varSamp, 3) : "—";
            h.q('[data-out="sdSamp"]').textContent = n > 1 ? h.fmt(sdSamp, 3) : "—";
            h.q('[data-out="sorted"]').textContent = sorted.map((v) => h.fmt(v, 3)).join(", ");
          }

          h.on("textarea", "input", calc);
          calc();
        }
      },

      /* 15. حاسبة الكسور وتبسيطها */
      {
        id: "fraction-calc",
        title: "حاسبة الكسور وتبسيطها",
        shortTitle: "حاسبة الكسور وتبسيطها",
        subtitle: "جمع وطرح وضرب وقسمة الكسور وتبسيطها وتحويل العشري إلى كسر",
        keywords: "كسور كسر بسط مقام تبسيط عشري جمع طرح ضرب قسمة",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="ops">العمليات على كسرين</button>
            <button type="button" class="sub-tab" data-st="dec">عشري ← كسر مبسّط</button>
          </div>

          <div class="card" data-sp="ops">
            <div class="input-grid three-cols">
              <div class="field">
                <label>الكسر الأول (البسط)</label>
                <input type="number" data-f="n1" inputmode="numeric" value="3">
              </div>
              <div class="field">
                <label>العملية</label>
                <select data-f="op">
                  <option value="+" selected>جمع (+)</option>
                  <option value="-">طرح (−)</option>
                  <option value="*">ضرب (×)</option>
                  <option value="/">قسمة (÷)</option>
                </select>
              </div>
              <div class="field">
                <label>الكسر الثاني (البسط)</label>
                <input type="number" data-f="n2" inputmode="numeric" value="5">
              </div>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>مقام الكسر الأول</label>
                <input type="number" data-f="d1" inputmode="numeric" value="4">
              </div>
              <div class="field">
                <label>مقام الكسر الثاني</label>
                <input type="number" data-f="d2" inputmode="numeric" value="6">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الكسر الناتج في أبسط صورة</span>
              <strong class="hero-value" data-out="frac" dir="ltr">19 / 12</strong>
              <div class="hero-sub-grid">
                <div><small>بصيغة عدد كسري</small><b data-out="mixed" dir="ltr">1  7/12</b></div>
                <div><small>القيمة العشرية</small><b data-out="dec" dir="ltr">1.5833</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="dec" hidden>
            <div class="field">
              <label>أدخل رقماً عشرياً (مثلاً: 0.75 أو 1.375)</label>
              <input type="number" data-f="decIn" inputmode="decimal" value="0.375" step="any">
            </div>

            <div class="hero-result-box">
              <span class="hero-label">الكسر المبسّط المكافئ</span>
              <strong class="hero-value" data-out="d2f" dir="ltr">3 / 8</strong>
              <div class="hero-sub-grid">
                <div><small>عدد كسري</small><b data-out="d2m" dir="ltr">3/8</b></div>
                <div><small>النسبة المئوية</small><b data-out="d2p">37.5%</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function formatFraction(num, den) {
            if (den === 0) return { frac: "خطأ (قسمة على صفر)", mixed: "—", dec: "—" };
            if (num === 0) return { frac: "0", mixed: "0", dec: "0" };

            const sign = (num < 0) !== (den < 0) ? -1 : 1;
            let a = Math.abs(Math.round(num));
            let b = Math.abs(Math.round(den));
            const g = gcd(a, b) || 1;
            a /= g;
            b /= g;

            const signedA = sign * a;
            const frac = b === 1 ? `${signedA}` : `${signedA} / ${b}`;
            let mixed = frac;
            if (b !== 1 && a > b) {
              const whole = Math.floor(a / b);
              const rem = a % b;
              mixed = `${sign < 0 ? "-" : ""}${whole}  ${rem}/${b}`;
            }
            return { frac, mixed, dec: h.fmt((sign * a) / b, 6) };
          }

          function calc() {
            const n1 = Math.round(h.num('[data-f="n1"]', 0));
            const d1 = Math.round(h.num('[data-f="d1"]', 1));
            const n2 = Math.round(h.num('[data-f="n2"]', 0));
            const d2 = Math.round(h.num('[data-f="d2"]', 1));
            const op = h.q('[data-f="op"]').value;

            let rn = 0, rd = 1;
            if (d1 === 0 || d2 === 0) {
              rd = 0;
            } else if (op === "+") {
              rn = n1 * d2 + n2 * d1;
              rd = d1 * d2;
            } else if (op === "-") {
              rn = n1 * d2 - n2 * d1;
              rd = d1 * d2;
            } else if (op === "*") {
              rn = n1 * n2;
              rd = d1 * d2;
            } else if (op === "/") {
              rn = n1 * d2;
              rd = d1 * n2;
            }

            const res = formatFraction(rn, rd);
            h.q('[data-out="frac"]').textContent = res.frac;
            h.q('[data-out="mixed"]').textContent = res.mixed;
            h.q('[data-out="dec"]').textContent = res.dec;

            // عشري إلى كسر
            const decRaw = h.normalizeDigits(h.q('[data-f="decIn"]').value);
            const decVal = parseFloat(decRaw);
            if (!Number.isFinite(decVal)) {
              h.q('[data-out="d2f"]').textContent = "—";
              h.q('[data-out="d2m"]').textContent = "—";
              h.q('[data-out="d2p"]').textContent = "—";
            } else {
              const str = decVal.toString();
              const decimals = str.includes(".") ? Math.min(6, str.split(".")[1].length) : 0;
              const scale = Math.pow(10, decimals);
              const out = formatFraction(Math.round(decVal * scale), scale);
              h.q('[data-out="d2f"]').textContent = out.frac;
              h.q('[data-out="d2m"]').textContent = out.mixed;
              h.q('[data-out="d2p"]').textContent = `${h.fmt(decVal * 100, 3)}%`;
            }
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      },

      /* 16. فاحص الأعداد الأولية و GCD / LCM */
      {
        id: "prime-gcd-lcm",
        title: "فاحص الأعداد الأولية و GCD / LCM",
        shortTitle: "الأولية و GCD / LCM",
        subtitle: "افحص أي عدد وحلّله لعوامله الأولية، واحسب القاسم الأكبر والمضاعف الأصغر",
        keywords: "عدد اولي عوامل اولية قاسم مشترك اكبر مضاعف اصغر gcd lcm",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="prime">فحص عدد أولي وتحليله</button>
            <button type="button" class="sub-tab" data-st="gcd">حساب GCD و LCM</button>
          </div>

          <div class="card" data-sp="prime">
            <div class="field">
              <label>أدخل عدداً صحيحاً موجباً (حتى 10,000,000,000)</label>
              <input type="number" data-f="pNum" inputmode="numeric" value="360" min="1">
            </div>

            <div class="hero-result-box">
              <span class="hero-label">حالة العدد</span>
              <strong class="hero-value hero-sm" data-out="pStatus">ليس عدداً أولياً (مركّب)</strong>
              <div class="hero-sub-grid">
                <div><small>التحليل للعوامل الأولية</small><b data-out="pFactors" dir="ltr">2³ × 3² × 5</b></div>
                <div><small>عدد القواسم الكلي</small><b data-out="pDivCount">24 قاسماً</b></div>
              </div>
              <p class="hero-note" data-out="pNext">—</p>
            </div>
          </div>

          <div class="card" data-sp="gcd" hidden>
            <div class="field">
              <label>أدخل عددين أو أكثر مفصولين بمسافة أو فاصلة</label>
              <input type="text" data-f="gNums" value="24, 36, 60" dir="ltr">
            </div>

            <div class="hero-result-box">
              <span class="hero-label">القاسم المشترك الأكبر (GCD)</span>
              <strong class="hero-value" data-out="gcdOut">12</strong>
              <div class="hero-sub-grid">
                <div><small>المضاعف المشترك الأصغر (LCM)</small><b data-out="lcmOut">360</b></div>
                <div><small>عدد الأرقام المدخلة</small><b data-out="gCount">3 أرقام</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          function isPrime(n) {
            if (n < 2) return false;
            if (n === 2 || n === 3) return true;
            if (n % 2 === 0 || n % 3 === 0) return false;
            for (let i = 5; i * i <= n; i += 6) {
              if (n % i === 0 || n % (i + 2) === 0) return false;
            }
            return true;
          }

          function factorize(n) {
            const map = new Map();
            let d = 2;
            let rem = n;
            while (d * d <= rem) {
              while (rem % d === 0) {
                map.set(d, (map.get(d) || 0) + 1);
                rem /= d;
              }
              d = d === 2 ? 3 : d + 2;
            }
            if (rem > 1) map.set(rem, (map.get(rem) || 0) + 1);
            return map;
          }

          const sup = (exp) =>
            exp === 1
              ? ""
              : String(exp)
                  .split("")
                  .map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)] || c)
                  .join("");

          function calc() {
            const n = Math.floor(Math.abs(h.num('[data-f="pNum"]', 0)));
            if (n < 2 || n > 1e10) {
              h.q('[data-out="pStatus"]').textContent = n > 1e10 ? "الرقم كبير جداً" : "أدخل عدداً أكبر من 1";
              h.q('[data-out="pFactors"]').textContent = "—";
              h.q('[data-out="pDivCount"]').textContent = "—";
              h.q('[data-out="pNext"]').textContent = "—";
            } else {
              const prime = isPrime(n);
              const fMap = factorize(n);
              const factorStr = [...fMap.entries()].map(([p, e]) => `${p}${sup(e)}`).join(" × ");
              const divCount = [...fMap.values()].reduce((acc, e) => acc * (e + 1), 1);

              let nextP = n + 1;
              while (!isPrime(nextP) && nextP - n < 5000) nextP++;

              h.q('[data-out="pStatus"]').textContent = prime ? "✅ عدد أولي (Prime)" : "عدد مركّب (غير أولي)";
              h.q('[data-out="pFactors"]').textContent = factorStr;
              h.q('[data-out="pDivCount"]').textContent = `${h.fmt(divCount, 0)} قاسماً`;
              h.q('[data-out="pNext"]').textContent = `أقرب عدد أولي تالٍ: ${nextP.toLocaleString("en-US")}`;
            }

            // GCD & LCM
            const raw = h.normalizeDigits(h.q('[data-f="gNums"]').value);
            const nums = raw
              .split(/[\s,;،؛]+/)
              .map((s) => Math.abs(Math.floor(Number(s))))
              .filter((v) => Number.isFinite(v) && v > 0);

            if (nums.length < 2) {
              h.q('[data-out="gcdOut"]').textContent = "أدخل عددين على الأقل";
              h.q('[data-out="lcmOut"]').textContent = "—";
              h.q('[data-out="gCount"]').textContent = `${nums.length}`;
            } else {
              const g = nums.reduce((a, b) => gcd(a, b));
              const l = nums.reduce((a, b) => lcm(a, b));
              h.q('[data-out="gcdOut"]').textContent = h.fmt(g, 0);
              h.q('[data-out="lcmOut"]').textContent = Number.isFinite(l) ? h.fmt(l, 0) : "كبير جداً";
              h.q('[data-out="gCount"]').textContent = `${nums.length} أرقام`;
            }
          }

          h.on("input", "input", calc);
          calc();
        }
      },

      /* 17. حاسبة الأشكال الهندسية (2D و 3D) */
      {
        id: "geometry-calc",
        title: "حاسبة الأشكال الهندسية (2D و 3D)",
        shortTitle: "الأشكال الهندسية 2D/3D",
        subtitle: "احسب المساحة والمحيط والحجم للدائرة والمثلث والأسطوانة والكرة والمخروط",
        keywords: "هندسة دائرة مثلث اسطوانة كرة مخروط شبه منحرف مساحة حجم محيط",
        html: `
          <div class="card">
            <div class="field">
              <label>اختر الشكل الهندسي</label>
              <select data-f="shape">
                <optgroup label="أشكال ثنائية الأبعاد (2D)">
                  <option value="circle" selected>⭕ الدائرة</option>
                  <option value="triangle">🔺 المثلث (قاعدة وارتفاع)</option>
                  <option value="triangle3">📐 المثلث (بأطوال أضلاعه الثلاثة)</option>
                  <option value="trapezoid">⏢ شبه المنحرف</option>
                </optgroup>
                <optgroup label="مجسمات ثلاثية الأبعاد (3D)">
                  <option value="cylinder">🛢️ الأسطوانة</option>
                  <option value="sphere">🌐 الكرة</option>
                  <option value="cone">🍦 المخروط</option>
                  <option value="cube">🧊 المكعب</option>
                </optgroup>
              </select>
            </div>

            <div class="input-grid three-cols" data-wrap="inputs"></div>

            <div class="hero-result-box">
              <span class="hero-label" data-out="mainLabel">المساحة</span>
              <strong class="hero-value" data-out="mainVal">—</strong>
              <div class="hero-sub-grid" data-out="subGrid"></div>
            </div>
          </div>
        `,
        init(root, h) {
          const SHAPES = {
            circle: {
              fields: [{ k: "r", l: "نصف القطر (r)", v: 5 }],
              calc: ({ r }) => ({
                mainLabel: "مساحة الدائرة",
                mainVal: `${h.fmt(Math.PI * r * r, 3)} وحدة²`,
                subs: [
                  ["محيط الدائرة", `${h.fmt(2 * Math.PI * r, 3)} وحدة`],
                  ["القطر الكامل (d)", `${h.fmt(2 * r, 3)} وحدة`]
                ]
              })
            },
            triangle: {
              fields: [
                { k: "b", l: "القاعدة (b)", v: 10 },
                { k: "h", l: "الارتفاع (h)", v: 6 }
              ],
              calc: ({ b, h: ht }) => ({
                mainLabel: "مساحة المثلث",
                mainVal: `${h.fmt(0.5 * b * ht, 3)} وحدة²`,
                subs: [
                  ["الوتر (لو كان قائم الزاوية)", `${h.fmt(Math.hypot(b, ht), 3)} وحدة`],
                  ["القانون", "½ × القاعدة × الارتفاع"]
                ]
              })
            },
            triangle3: {
              fields: [
                { k: "a", l: "الضلع الأول (a)", v: 5 },
                { k: "b", l: "الضلع الثاني (b)", v: 6 },
                { k: "c", l: "الضلع الثالث (c)", v: 7 }
              ],
              calc: ({ a, b, c }) => {
                const valid = a + b > c && a + c > b && b + c > a;
                const p = a + b + c;
                const s = p / 2;
                const area = valid ? Math.sqrt(s * (s - a) * (s - b) * (s - c)) : NaN;
                return {
                  mainLabel: "مساحة المثلث (صيغة هيرون)",
                  mainVal: valid ? `${h.fmt(area, 3)} وحدة²` : "أضلاع لا تكوّن مثلثاً",
                  subs: [
                    ["محيط المثلث", `${h.fmt(p, 3)} وحدة`],
                    ["نصف المحيط (s)", `${h.fmt(s, 3)} وحدة`]
                  ]
                };
              }
            },
            trapezoid: {
              fields: [
                { k: "a", l: "القاعدة العليا (a)", v: 8 },
                { k: "b", l: "القاعدة السفلى (b)", v: 12 },
                { k: "h", l: "الارتفاع (h)", v: 5 }
              ],
              calc: ({ a, b, h: ht }) => ({
                mainLabel: "مساحة شبه المنحرف",
                mainVal: `${h.fmt(((a + b) / 2) * ht, 3)} وحدة²`,
                subs: [
                  ["متوسط القاعدتين", `${h.fmt((a + b) / 2, 3)} وحدة`],
                  ["القانون", "((a + b) ÷ 2) × h"]
                ]
              })
            },
            cylinder: {
              fields: [
                { k: "r", l: "نصف القطر (r)", v: 3 },
                { k: "h", l: "الارتفاع (h)", v: 10 }
              ],
              calc: ({ r, h: ht }) => {
                const vol = Math.PI * r * r * ht;
                const side = 2 * Math.PI * r * ht;
                const total = side + 2 * Math.PI * r * r;
                return {
                  mainLabel: "حجم الأسطوانة",
                  mainVal: `${h.fmt(vol, 3)} وحدة³`,
                  subs: [
                    ["المساحة الجانبية", `${h.fmt(side, 3)} وحدة²`],
                    ["المساحة السطحية الكلية", `${h.fmt(total, 3)} وحدة²`]
                  ]
                };
              }
            },
            sphere: {
              fields: [{ k: "r", l: "نصف القطر (r)", v: 4 }],
              calc: ({ r }) => ({
                mainLabel: "حجم الكرة",
                mainVal: `${h.fmt((4 / 3) * Math.PI * r * r * r, 3)} وحدة³`,
                subs: [
                  ["المساحة السطحية", `${h.fmt(4 * Math.PI * r * r, 3)} وحدة²`],
                  ["القطر الكامل", `${h.fmt(2 * r, 3)} وحدة`]
                ]
              })
            },
            cone: {
              fields: [
                { k: "r", l: "نصف القطر (r)", v: 3 },
                { k: "h", l: "الارتفاع (h)", v: 8 }
              ],
              calc: ({ r, h: ht }) => {
                const slant = Math.hypot(r, ht);
                const vol = (Math.PI * r * r * ht) / 3;
                const surf = Math.PI * r * (r + slant);
                return {
                  mainLabel: "حجم المخروط",
                  mainVal: `${h.fmt(vol, 3)} وحدة³`,
                  subs: [
                    ["المساحة السطحية الكلية", `${h.fmt(surf, 3)} وحدة²`],
                    ["طول الراسم المائل (l)", `${h.fmt(slant, 3)} وحدة`]
                  ]
                };
              }
            },
            cube: {
              fields: [{ k: "a", l: "طول الضلع (a)", v: 5 }],
              calc: ({ a }) => ({
                mainLabel: "حجم المكعب",
                mainVal: `${h.fmt(a * a * a, 3)} وحدة³`,
                subs: [
                  ["المساحة السطحية (6 أوجه)", `${h.fmt(6 * a * a, 3)} وحدة²`],
                  ["القطر الفراغي", `${h.fmt(a * Math.sqrt(3), 3)} وحدة`]
                ]
              })
            }
          };

          const shapeSel = h.q('[data-f="shape"]');
          const inputsWrap = h.q('[data-wrap="inputs"]');

          function buildFields() {
            const cfg = SHAPES[shapeSel.value] || SHAPES.circle;
            inputsWrap.innerHTML = cfg.fields
              .map(
                (f) => `
              <div class="field">
                <label>${f.l}</label>
                <input type="number" data-g="${f.k}" inputmode="decimal" value="${f.v}" min="0" step="any">
              </div>`
              )
              .join("");
            calc();
          }

          function calc() {
            const cfg = SHAPES[shapeSel.value] || SHAPES.circle;
            const vals = {};
            cfg.fields.forEach((f) => {
              vals[f.k] = Math.max(0, h.num(`[data-g="${f.k}"]`, 0));
            });
            const res = cfg.calc(vals);
            h.q('[data-out="mainLabel"]').textContent = res.mainLabel;
            h.q('[data-out="mainVal"]').textContent = res.mainVal;
            h.q('[data-out="subGrid"]').innerHTML = res.subs
              .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`)
              .join("");
          }

          shapeSel.addEventListener("change", buildFields);
          inputsWrap.addEventListener("input", calc);
          buildFields();
        }
      },

      /* 18. حاسبة التناسب (قاعدة الثلاثة — طردي وعكسي) */
      {
        id: "rule-of-three",
        title: "حاسبة التناسب (قاعدة الثلاثة)",
        shortTitle: "التناسب (قاعدة الثلاثة)",
        subtitle: "إذا كانت A تعطي B فكم تعطي C؟ يدعم التناسب الطردي والعكسي",
        keywords: "تناسب قاعدة ثلاثة طردي عكسي نسبة مقص ضرب تبادلي",
        html: `
          <div class="card">
            <div class="field">
              <label>نوع التناسب</label>
              <select data-f="mode">
                <option value="direct" selected>تناسب طردي (كلما زاد الأول زاد الثاني)</option>
                <option value="inverse">تناسب عكسي (كلما زاد الأول قل الثاني — كالعمال والزمن)</option>
              </select>
            </div>

            <div class="input-grid">
              <div class="field">
                <label>القيمة A (المعروفة الأولى)</label>
                <input type="number" data-f="a" inputmode="decimal" value="3" step="any">
              </div>
              <div class="field">
                <label>تعطي القيمة B (المقابلة لها)</label>
                <input type="number" data-f="b" inputmode="decimal" value="15000" step="any">
              </div>
            </div>

            <div class="field">
              <label>فإن القيمة C (المطلوب حساب مقابلها)</label>
              <input type="number" data-f="c" inputmode="decimal" value="7" step="any">
            </div>

            <div class="hero-result-box">
              <span class="hero-label">القيمة المجهولة (X)</span>
              <strong class="hero-value" data-out="x">35,000</strong>
              <p class="hero-note" data-out="formula">X = (B × C) ÷ A</p>
            </div>
          </div>
        `,
        init(root, h) {
          function calc() {
            const mode = h.q('[data-f="mode"]').value;
            const a = h.num('[data-f="a"]', 0);
            const b = h.num('[data-f="b"]', 0);
            const c = h.num('[data-f="c"]', 0);

            if (mode === "direct") {
              if (a === 0) {
                h.q('[data-out="x"]').textContent = "A لا يمكن أن تساوي 0";
              } else {
                const x = (b * c) / a;
                h.q('[data-out="x"]').textContent = h.fmt(x, 4);
              }
              h.q('[data-out="formula"]').textContent = `تناسب طردي: X = (${h.fmt(b, 2)} × ${h.fmt(c, 2)}) ÷ ${h.fmt(a, 2)}`;
            } else {
              if (c === 0) {
                h.q('[data-out="x"]').textContent = "C لا يمكن أن تساوي 0";
              } else {
                const x = (a * b) / c;
                h.q('[data-out="x"]').textContent = h.fmt(x, 4);
              }
              h.q('[data-out="formula"]').textContent = `تناسب عكسي: X = (${h.fmt(a, 2)} × ${h.fmt(b, 2)}) ÷ ${h.fmt(c, 2)}`;
            }
          }

          h.on("input, select", "input change", calc);
          calc();
        }
      }
    ]
  });
})();