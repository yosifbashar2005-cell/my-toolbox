/* =========================================================
   ⏱️ قسم الوقت، التنظيم، والإنتاجية (7 أدوات) — tools-time.js
   ========================================================= */

(function () {
  if (!window.ToolboxEngine) return;

  // دوال تحويل دقيقة بين الميلادي والهجري عبر رقم اليوم اليولياني (JDN)
  function gregToJdn(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return (
      d +
      Math.floor((153 * mm + 2) / 5) +
      365 * yy +
      Math.floor(yy / 4) -
      Math.floor(yy / 100) +
      Math.floor(yy / 400) -
      32045
    );
  }

  function jdnToGreg(jdn) {
    const a = jdn + 32044;
    const b = Math.floor((4 * a + 3) / 146097);
    const c = a - Math.floor((146097 * b) / 4);
    const d = Math.floor((4 * c + 3) / 1461);
    const e = c - Math.floor((1461 * d) / 4);
    const m = Math.floor((5 * e + 2) / 153);
    const day = e - Math.floor((153 * m + 2) / 5) + 1;
    const month = m + 3 - 12 * Math.floor(m / 10);
    const year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { year, month, day };
  }

  function hijriToJdn(y, m, d) {
    return (
      Math.floor((11 * y + 3) / 30) +
      354 * y +
      30 * m -
      Math.floor((m - 1) / 2) +
      d +
      1948440 -
      385
    );
  }

  function jdnToHijri(jdn) {
    let l = jdn - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j =
      Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
      Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l =
      l -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    const month = Math.floor((24 * l) / 709);
    const day = l - Math.floor((709 * month) / 24);
    const year = 30 * n + j - 30;
    return { year, month, day };
  }

  const HIJRI_MONTHS = [
    "محرم", "صفر", "ربيع الأول", "ربيع الآخر",
    "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
    "رمضان", "شوال", "ذو القعدة", "ذو الحجة"
  ];

  const GREG_MONTHS = [
    "كانون الثاني", "شباط", "آذار", "نيسان",
    "أيار", "حزيران", "تموز", "آب",
    "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"
  ];

  const WEEKDAYS_AR = [
    "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"
  ];

  const pad2 = (n) => String(Math.floor(Math.abs(n))).padStart(2, "0");

  ToolboxEngine.registerGroup({
    id: "time-pro",
    name: "الوقت والتنظيم والإنتاجية",
    icon: "⏱️",
    tools: [
      /* 27. ساعة إيقاف (Stopwatch) مع اللفات */
      {
        id: "stopwatch",
        title: "ساعة إيقاف (Stopwatch) مع اللفات",
        shortTitle: "ساعة الإيقاف واللفات",
        subtitle: "قياس الزمن بدقة أجزاء الثانية مع تسجيل الفواصل واللفات",
        keywords: "ساعة ايقاف ستوب واتش stopwatch لفات لاب رياضة وقت عداد",
        html: `
          <div class="card">
            <div class="tbx-timer-display">
              <div class="tbx-timer-digits" data-out="disp">00:00.00</div>
              <div class="tbx-timer-sub" data-out="status">جاهز للبدء</div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="toggle">▶ ابدأ</button>
              <button type="button" class="tbx-btn" data-act="lap" disabled>🏁 تسجيل لفة</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="reset">↺ تصفير</button>
            </div>

            <div class="section-divider"><span>اللفات المسجلة (<b data-out="lapCount">0</b>)</span></div>
            <div class="tbx-lap-list" data-out="laps">
              <div class="tbx-empty">اضغط «تسجيل لفة» أثناء التشغيل لحفظ الفواصل</div>
            </div>
          </div>
        `,
        init(root, h) {
          let running = false;
          let startTime = 0;
          let elapsed = 0;
          let lastLapElapsed = 0;
          let laps = [];
          let rafId = null;

          const dispEl = h.q('[data-out="disp"]');
          const statusEl = h.q('[data-out="status"]');
          const toggleBtn = h.q('[data-act="toggle"]');
          const lapBtn = h.q('[data-act="lap"]');
          const lapsEl = h.q('[data-out="laps"]');
          const countEl = h.q('[data-out="lapCount"]');

          function formatMs(ms) {
            const totalCs = Math.floor(ms / 10);
            const cs = totalCs % 100;
            const totalSec = Math.floor(totalCs / 100);
            const sec = totalSec % 60;
            const min = Math.floor(totalSec / 60) % 60;
            const hr = Math.floor(totalSec / 3600);
            return hr > 0
              ? `${pad2(hr)}:${pad2(min)}:${pad2(sec)}.${pad2(cs)}`
              : `${pad2(min)}:${pad2(sec)}.${pad2(cs)}`;
          }

          function tick() {
            if (!running) return;
            const nowElapsed = elapsed + (performance.now() - startTime);
            dispEl.textContent = formatMs(nowElapsed);
            rafId = requestAnimationFrame(tick);
          }

          function renderLaps() {
            countEl.textContent = String(laps.length);
            if (!laps.length) {
              lapsEl.innerHTML = `<div class="tbx-empty">اضغط «تسجيل لفة» أثناء التشغيل لحفظ الفواصل</div>`;
              return;
            }
            const splits = laps.map((l) => l.split);
            const minSplit = laps.length > 1 ? Math.min(...splits) : -1;
            const maxSplit = laps.length > 1 ? Math.max(...splits) : -1;

            lapsEl.innerHTML = laps
              .map((l) => {
                const badge =
                  l.split === minSplit
                    ? " ⚡ أسرع"
                    : l.split === maxSplit
                    ? " 🐢 أبطأ"
                    : "";
                return `
                  <div class="tbx-kv-item">
                    <span>لفة #${l.num}${badge}</span>
                    <strong class="tbx-mono">+${formatMs(l.split)} <small style="color:var(--muted);font-weight:600;">(${formatMs(l.total)})</small></strong>
                  </div>`;
              })
              .join("");
          }

          toggleBtn.addEventListener("click", () => {
            if (!running) {
              running = true;
              startTime = performance.now();
              toggleBtn.textContent = "⏸ إيقاف مؤقت";
              toggleBtn.classList.remove("tbx-btn-primary");
              toggleBtn.classList.add("tbx-btn-success");
              lapBtn.disabled = false;
              statusEl.textContent = "قيد التشغيل...";
              tick();
            } else {
              running = false;
              elapsed += performance.now() - startTime;
              cancelAnimationFrame(rafId);
              dispEl.textContent = formatMs(elapsed);
              toggleBtn.textContent = "▶ استكمال";
              toggleBtn.classList.add("tbx-btn-primary");
              toggleBtn.classList.remove("tbx-btn-success");
              statusEl.textContent = "متوقف مؤقتاً";
            }
          });

          lapBtn.addEventListener("click", () => {
            const total = running ? elapsed + (performance.now() - startTime) : elapsed;
            const split = total - lastLapElapsed;
            lastLapElapsed = total;
            laps.unshift({ num: laps.length + 1, split, total });
            h.beep(980, 60);
            renderLaps();
          });

          h.q('[data-act="reset"]').addEventListener("click", () => {
            running = false;
            cancelAnimationFrame(rafId);
            elapsed = 0;
            lastLapElapsed = 0;
            laps = [];
            dispEl.textContent = "00:00.00";
            statusEl.textContent = "جاهز للبدء";
            toggleBtn.textContent = "▶ ابدأ";
            toggleBtn.classList.add("tbx-btn-primary");
            toggleBtn.classList.remove("tbx-btn-success");
            lapBtn.disabled = true;
            renderLaps();
          });
        }
      },

      /* 28. مؤقت تنازلي (Countdown Timer) */
      {
        id: "countdown-timer",
        title: "مؤقت تنازلي (Countdown Timer)",
        shortTitle: "مؤقت تنازلي صوتي",
        subtitle: "مؤقت سريع للطبخ أو التمرين أو الدراسة مع تنبيه صوتي عند الانتهاء",
        keywords: "مؤقت تنازلي تايمر timer منبه طبخ تمرين دقائق ثواني",
        html: `
          <div class="card">
            <div class="chip-presets">
              <span>أوقات سريعة:</span>
              <button type="button" class="preset-chip" data-sec="60">1 دقيقة</button>
              <button type="button" class="preset-chip" data-sec="180">3 دقائق</button>
              <button type="button" class="preset-chip" data-sec="300">5 دقائق</button>
              <button type="button" class="preset-chip" data-sec="600">10 دقائق</button>
              <button type="button" class="preset-chip" data-sec="900">15 دقيقة</button>
              <button type="button" class="preset-chip" data-sec="1800">30 دقيقة</button>
            </div>

            <div class="input-grid three-cols">
              <div class="field">
                <label>ساعات</label>
                <input type="number" data-f="hr" inputmode="numeric" value="0" min="0" max="99">
              </div>
              <div class="field">
                <label>دقائق</label>
                <input type="number" data-f="min" inputmode="numeric" value="5" min="0" max="59">
              </div>
              <div class="field">
                <label>ثوانٍ</label>
                <input type="number" data-f="sec" inputmode="numeric" value="0" min="0" max="59">
              </div>
            </div>

            <div class="tbx-timer-display">
              <div class="tbx-timer-digits" data-out="disp">00:05:00</div>
              <div class="tbx-timer-sub" data-out="status">اضغط ابدأ لتشغيل المؤقت</div>
              <div class="tbx-meter-track" style="margin-top:14px;">
                <div class="tbx-meter-fill" data-out="bar" style="width:100%;"></div>
              </div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="toggle">▶ ابدأ</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="reset">↺ إعادة ضبط</button>
            </div>
          </div>
        `,
        init(root, h) {
          let totalMs = 300000;
          let remainingMs = 300000;
          let endTime = 0;
          let running = false;
          let timerId = null;

          const dispEl = h.q('[data-out="disp"]');
          const statusEl = h.q('[data-out="status"]');
          const barEl = h.q('[data-out="bar"]');
          const toggleBtn = h.q('[data-act="toggle"]');

          function formatSec(ms) {
            const sTotal = Math.ceil(Math.max(0, ms) / 1000);
            const hr = Math.floor(sTotal / 3600);
            const min = Math.floor((sTotal % 3600) / 60);
            const sec = sTotal % 60;
            return `${pad2(hr)}:${pad2(min)}:${pad2(sec)}`;
          }

          function readInputs() {
            const hr = Math.max(0, Math.floor(h.num('[data-f="hr"]')));
            const min = Math.max(0, Math.floor(h.num('[data-f="min"]')));
            const sec = Math.max(0, Math.floor(h.num('[data-f="sec"]')));
            return (hr * 3600 + min * 60 + sec) * 1000;
          }

          function render() {
            dispEl.textContent = formatSec(remainingMs);
            const pct = totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;
            barEl.style.width = `${pct}%`;
            barEl.style.background = pct <= 20 ? "var(--red)" : pct <= 45 ? "var(--amber)" : "var(--accent)";
          }

          function stopTimer() {
            running = false;
            clearInterval(timerId);
            toggleBtn.textContent = "▶ ابدأ";
          }

          function tick() {
            remainingMs = endTime - Date.now();
            if (remainingMs <= 0) {
              remainingMs = 0;
              render();
              stopTimer();
              statusEl.textContent = "⏰ انتهى الوقت!";
              h.playAlertPattern();
              h.toast("⏰ انتهى وقت المؤقت التنازلي!");
              return;
            }
            render();
          }

          h.on("input", "input", () => {
            if (running) return;
            totalMs = readInputs();
            remainingMs = totalMs;
            statusEl.textContent = "اضغط ابدأ لتشغيل المؤقت";
            render();
          });

          h.qa("[data-sec]").forEach((btn) => {
            btn.addEventListener("click", () => {
              stopTimer();
              const s = Number(btn.dataset.sec);
              h.q('[data-f="hr"]').value = Math.floor(s / 3600);
              h.q('[data-f="min"]').value = Math.floor((s % 3600) / 60);
              h.q('[data-f="sec"]').value = s % 60;
              totalMs = s * 1000;
              remainingMs = totalMs;
              statusEl.textContent = "جاهز للبدء";
              render();
            });
          });

          toggleBtn.addEventListener("click", () => {
            if (!running) {
              if (remainingMs <= 0) {
                totalMs = readInputs();
                remainingMs = totalMs;
              }
              if (remainingMs <= 0) {
                h.toast("أدخل مدة زمنية أكبر من صفر");
                return;
              }
              running = true;
              endTime = Date.now() + remainingMs;
              toggleBtn.textContent = "⏸ إيقاف مؤقت";
              statusEl.textContent = "العدّ التنازلي جارٍ...";
              timerId = setInterval(tick, 150);
              tick();
            } else {
              remainingMs = Math.max(0, endTime - Date.now());
              stopTimer();
              toggleBtn.textContent = "▶ استكمال";
              statusEl.textContent = "متوقف مؤقتاً";
              render();
            }
          });

          h.q('[data-act="reset"]').addEventListener("click", () => {
            stopTimer();
            totalMs = readInputs();
            remainingMs = totalMs;
            statusEl.textContent = "تمت إعادة الضبط";
            render();
          });

          render();
        }
      },

      /* 29. مؤقت بومودورو (Pomodoro) */
      {
        id: "pomodoro",
        title: "مؤقت بومودورو (Pomodoro)",
        shortTitle: "مؤقت بومودورو للتركيز",
        subtitle: "نظّم دراستك وعملك بدورات تركيز (25 دقيقة) واستراحات قصيرة وطويلة",
        keywords: "بومودورو pomodoro تركيز دراسة عمل استراحة جلسات انتاجية",
        html: `
          <div class="card">
            <div class="sub-tabs">
              <button type="button" class="sub-tab active" data-pm="work">🎯 تركيز (25د)</button>
              <button type="button" class="sub-tab" data-pm="short">☕ استراحة قصيرة (5د)</button>
              <button type="button" class="sub-tab" data-pm="long">🌿 استراحة طويلة (15د)</button>
            </div>

            <div class="tbx-timer-display">
              <div class="tbx-timer-digits" data-out="disp">25:00</div>
              <div class="tbx-timer-sub" data-out="phase">جلسة تركيز عميق</div>
              <div class="tbx-meter-track" style="margin-top:14px;">
                <div class="tbx-meter-fill" data-out="bar" style="width:100%;"></div>
              </div>
            </div>

            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="toggle">▶ ابدأ الجلسة</button>
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="skip">⏭ التالي</button>
              <button type="button" class="tbx-btn tbx-btn-danger tbx-btn-sm" data-act="reset">↺ إعادة</button>
            </div>

            <div class="section-divider"><span>تخصيص الدقائق (اختياري)</span></div>
            <div class="input-grid three-cols">
              <div class="field">
                <label>تركيز (د)</label>
                <input type="number" data-f="workMin" inputmode="numeric" value="25" min="1" max="120">
              </div>
              <div class="field">
                <label>قصيرة (د)</label>
                <input type="number" data-f="shortMin" inputmode="numeric" value="5" min="1" max="60">
              </div>
              <div class="field">
                <label>طويلة (د)</label>
                <input type="number" data-f="longMin" inputmode="numeric" value="15" min="1" max="60">
              </div>
            </div>

            <div class="tbx-stat-grid two-cols">
              <div class="tbx-stat-box">
                <small>جلسات التركيز المنجزة</small>
                <strong data-out="sessions">0 جلسة</strong>
              </div>
              <div class="tbx-stat-box">
                <small>إجمالي دقائق التركيز</small>
                <strong data-out="totalMins">0 دقيقة</strong>
              </div>
            </div>
            <div class="tbx-actions">
              <button type="button" class="tbx-btn tbx-btn-sm" data-act="clearStats">تصفير إحصائيات الجلسات</button>
            </div>
          </div>
        `,
        init(root, h) {
          let stats = h.store.get("pomoStats", { sessions: 0, mins: 0 });
          let mode = "work";
          let running = false;
          let totalMs = 25 * 60000;
          let remMs = totalMs;
          let endTime = 0;
          let timerId = null;

          const dispEl = h.q('[data-out="disp"]');
          const phaseEl = h.q('[data-out="phase"]');
          const barEl = h.q('[data-out="bar"]');
          const toggleBtn = h.q('[data-act="toggle"]');

          const phaseLabels = {
            work: "🎯 جلسة تركيز عميق",
            short: "☕ استراحة قصيرة — خذ نفساً",
            long: "🌿 استراحة طويلة — أحسنت الإنجاز!"
          };

          function getModeMins(m) {
            if (m === "short") return Math.max(1, h.num('[data-f="shortMin"]', 5));
            if (m === "long") return Math.max(1, h.num('[data-f="longMin"]', 15));
            return Math.max(1, h.num('[data-f="workMin"]', 25));
          }

          function renderStats() {
            h.q('[data-out="sessions"]').textContent = `${stats.sessions} جلسة`;
            h.q('[data-out="totalMins"]').textContent = `${stats.mins} دقيقة`;
          }

          function render() {
            const s = Math.ceil(Math.max(0, remMs) / 1000);
            dispEl.textContent = `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
            const pct = totalMs > 0 ? Math.max(0, Math.min(100, (remMs / totalMs) * 100)) : 0;
            barEl.style.width = `${pct}%`;
            barEl.style.background = mode === "work" ? "var(--accent)" : "var(--green)";
            phaseEl.textContent = phaseLabels[mode];
          }

          function stop() {
            running = false;
            clearInterval(timerId);
            toggleBtn.textContent = "▶ ابدأ الجلسة";
          }

          function setMode(nextMode) {
            stop();
            mode = nextMode;
            h.qa("[data-pm]").forEach((b) => b.classList.toggle("active", b.dataset.pm === mode));
            totalMs = getModeMins(mode) * 60000;
            remMs = totalMs;
            render();
          }

          function onFinish() {
            stop();
            h.playAlertPattern();
            if (mode === "work") {
              stats.sessions += 1;
              stats.mins += getModeMins("work");
              h.store.set("pomoStats", stats);
              renderStats();
              const nextBreak = stats.sessions % 4 === 0 ? "long" : "short";
              h.toast("🎉 أنجزت جلسة تركيز! حان وقت الاستراحة");
              setMode(nextBreak);
            } else {
              h.toast("⏰ انتهت الاستراحة! لنعد للتركيز");
              setMode("work");
            }
          }

          function tick() {
            remMs = endTime - Date.now();
            if (remMs <= 0) {
              remMs = 0;
              render();
              onFinish();
              return;
            }
            render();
          }

          h.qa("[data-pm]").forEach((btn) => {
            btn.addEventListener("click", () => setMode(btn.dataset.pm));
          });

          toggleBtn.addEventListener("click", () => {
            if (!running) {
              running = true;
              endTime = Date.now() + remMs;
              toggleBtn.textContent = "⏸ إيقاف مؤقت";
              timerId = setInterval(tick, 200);
              tick();
            } else {
              remMs = Math.max(0, endTime - Date.now());
              stop();
              toggleBtn.textContent = "▶ استكمال";
              render();
            }
          });

          h.q('[data-act="reset"]').addEventListener("click", () => setMode(mode));
          h.q('[data-act="skip"]').addEventListener("click", () => {
            setMode(mode === "work" ? "short" : "work");
          });

          h.on('[data-f="workMin"], [data-f="shortMin"], [data-f="longMin"]', "change", () => {
            if (!running) setMode(mode);
          });

          h.q('[data-act="clearStats"]').addEventListener("click", () => {
            stats = { sessions: 0, mins: 0 };
            h.store.set("pomoStats", stats);
            renderStats();
            h.toast("تم تصفير سجل بومودورو");
          });

          renderStats();
          setMode("work");
        }
      },

      /* 30. محوّل فروق التوقيت العالمي */
      {
        id: "world-clock",
        title: "محوّل فروق التوقيت العالمي",
        shortTitle: "فروق التوقيت العالمي",
        subtitle: "تابع وقت بغداد وأهم المدن العالمية (بكين، دبي، إسطنبول، لندن، نيويورك) وحوّل أي ساعة",
        keywords: "توقيت عالمي ساعة بغداد بكين الصين دبي اسطنبول لندن نيويورك فرق وقت",
        html: `
          <div class="card">
            <div class="sub-tabs">
              <button type="button" class="sub-tab active" data-wm="live">🕒 الوقت الآن (مباشر)</button>
              <button type="button" class="sub-tab" data-wm="custom">🔄 تحويل ساعة محددة</button>
            </div>

            <div data-wrap="customInputs" hidden>
              <div class="input-grid">
                <div class="field">
                  <label>المدينة المرجعية</label>
                  <select data-f="baseCity"></select>
                </div>
                <div class="field">
                  <label>الساعة في المدينة المرجعية</label>
                  <input type="time" data-f="baseTime" value="10:00">
                </div>
              </div>
            </div>

            <div class="tbx-clock-grid" data-out="grid"></div>
          </div>
        `,
        init(root, h) {
          const CITIES = [
            { id: "Asia/Baghdad", name: "بغداد", flag: "🇮🇶", home: true },
            { id: "Asia/Shanghai", name: "بكين / كوانزو", flag: "🇨🇳" },
            { id: "Asia/Dubai", name: "دبي", flag: "🇦🇪" },
            { id: "Asia/Riyadh", name: "الرياض", flag: "🇸🇦" },
            { id: "Europe/Istanbul", name: "إسطنبول", flag: "🇹🇷" },
            { id: "Africa/Cairo", name: "القاهرة", flag: "🇪🇬" },
            { id: "Europe/London", name: "لندن", flag: "🇬🇧" },
            { id: "Europe/Berlin", name: "برلين / أوروبا", flag: "🇩🇪" },
            { id: "America/New_York", name: "نيويورك", flag: "🇺🇸" },
            { id: "Asia/Tokyo", name: "طوكيو", flag: "🇯🇵" }
          ];

          const baseSel = h.q('[data-f="baseCity"]');
          baseSel.innerHTML = CITIES.map((c) => `<option value="${c.id}">${c.flag} ${c.name}</option>`).join("");

          let mode = "live";

          function getOffsetMins(tz, date) {
            const parts = new Intl.DateTimeFormat("en-US", {
              timeZone: tz,
              year: "numeric", month: "2-digit", day: "2-digit",
              hour: "2-digit", minute: "2-digit", second: "2-digit",
              hour12: false
            }).formatToParts(date);
            const m = {};
            parts.forEach((p) => (m[p.type] = p.value));
            const hr = m.hour === "24" ? 0 : Number(m.hour);
            const asUtc = Date.UTC(Number(m.year), Number(m.month) - 1, Number(m.day), hr, Number(m.minute), Number(m.second));
            const utc = Date.UTC(
              date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(),
              date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds()
            );
            return Math.round((asUtc - utc) / 60000);
          }

          function getTargetDate() {
            const now = new Date();
            if (mode === "live") return now;

            const baseTz = baseSel.value || "Asia/Baghdad";
            const tStr = h.q('[data-f="baseTime"]').value || "10:00";
            const [hh, mm] = tStr.split(":").map(Number);
            const baseOff = getOffsetMins(baseTz, now);
            const utcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0);
            return new Date(utcMidnight + (hh * 60 + mm - baseOff) * 60000);
          }

          function render() {
            const target = getTargetDate();
            const baghdadOff = getOffsetMins("Asia/Baghdad", target);

            h.q('[data-out="grid"]').innerHTML = CITIES.map((c) => {
              const off = getOffsetMins(c.id, target);
              const diffH = (off - baghdadOff) / 60;
              const diffText =
                c.id === "Asia/Baghdad"
                  ? "توقيتك المحلي"
                  : diffH === 0
                  ? "نفس توقيت بغداد"
                  : `${diffH > 0 ? "+" : "−"}${h.fmt(Math.abs(diffH), 1)} ساعة عن بغداد`;

              const timeStr = new Intl.DateTimeFormat("en-US", {
                timeZone: c.id,
                hour: "2-digit",
                minute: "2-digit",
                second: mode === "live" ? "2-digit" : undefined,
                hour12: true
              }).format(target);

              const hour24 = Number(
                new Intl.DateTimeFormat("en-US", { timeZone: c.id, hour: "2-digit", hour12: false }).format(target)
              );
              const isDay = hour24 >= 6 && hour24 < 18;
              const isWork = hour24 >= 9 && hour24 < 17;

              return `
                <div class="tbx-clock-card ${c.home ? "is-home" : ""}">
                  <div class="tbx-clock-city">
                    <span>${c.flag} ${c.name}</span>
                    <span>${isDay ? "☀️" : "🌙"}</span>
                  </div>
                  <div class="tbx-clock-time">${timeStr}</div>
                  <div class="tbx-clock-meta">${diffText}${isWork ? " • دوام" : ""}</div>
                </div>`;
            }).join("");
          }

          h.qa("[data-wm]").forEach((btn) => {
            btn.addEventListener("click", () => {
              mode = btn.dataset.wm;
              h.qa("[data-wm]").forEach((b) => b.classList.toggle("active", b === btn));
              h.q('[data-wrap="customInputs"]').hidden = mode !== "custom";
              render();
            });
          });

          h.on('[data-f="baseCity"], [data-f="baseTime"]', "input change", render);

          render();
          setInterval(() => {
            if (mode === "live" && !root.hidden) render();
          }, 1000);
        }
      },

      /* 31. العدّاد التنازلي للمناسبات */
      {
        id: "event-countdown",
        title: "العدّاد التنازلي للمناسبات",
        shortTitle: "عدّاد المناسبات والأحداث",
        subtitle: "أضف تواريخك المهمة (سفر، امتحان، مشروع، مناسبة) وتابع المتبقي لها بالثانية",
        keywords: "عداد تنازلي مناسبة حدث تاريخ سفر امتحان تخرج متبقي ايام",
        html: `
          <div class="card">
            <div class="input-grid">
              <div class="field">
                <label>اسم المناسبة أو الحدث</label>
                <input type="text" data-f="title" placeholder="مثلاً: بداية السنة الجديدة أو موعد السفر">
              </div>
              <div class="field">
                <label>التاريخ والوقت</label>
                <input type="datetime-local" data-f="dt">
              </div>
            </div>

            <div class="tbx-actions" style="margin-top:4px;">
              <button type="button" class="tbx-btn tbx-btn-primary" data-act="add">＋ حفظ المناسبة</button>
            </div>

            <div class="hero-result-box" data-wrap="featured">
              <span class="hero-label" data-out="featTitle">اختر مناسبة أو أضف واحدة</span>
              <div class="tbx-countdown-grid">
                <div class="tbx-cd-box"><strong data-out="d">0</strong><small>يوم</small></div>
                <div class="tbx-cd-box"><strong data-out="h">00</strong><small>ساعة</small></div>
                <div class="tbx-cd-box"><strong data-out="m">00</strong><small>دقيقة</small></div>
                <div class="tbx-cd-box"><strong data-out="s">00</strong><small>ثانية</small></div>
              </div>
              <p class="hero-note" data-out="featDate">—</p>
            </div>

            <div class="section-divider"><span>مناسباتك المحفوظة</span></div>
            <div class="tbx-kv-list" data-out="list"></div>
          </div>
        `,
        init(root, h) {
          const nextYear = new Date().getFullYear() + 1;
          const defaultEvents = [
            { id: 1, title: `بداية عام ${nextYear} 🎉`, dt: `${nextYear}-01-01T00:00` }
          ];

          let events = h.store.get("events", defaultEvents);
          if (!Array.isArray(events) || !events.length) events = defaultEvents;
          let selectedId = events[0].id;

          // تهيئة حقل التاريخ بعد 7 أيام افتراضياً
          const defDate = new Date(Date.now() + 7 * 86400000);
          h.q('[data-f="dt"]').value =
            `${defDate.getFullYear()}-${pad2(defDate.getMonth() + 1)}-${pad2(defDate.getDate())}T09:00`;

          function save() {
            h.store.set("events", events);
          }

          function renderList() {
            const listEl = h.q('[data-out="list"]');
            if (!events.length) {
              listEl.innerHTML = `<div class="tbx-empty">لا توجد مناسبات محفوظة بعد</div>`;
              return;
            }
            const now = Date.now();
            listEl.innerHTML = events
              .map((ev) => {
                const diffDays = Math.ceil((new Date(ev.dt).getTime() - now) / 86400000);
                const badge = diffDays > 0 ? `باقي ${diffDays} يوم` : diffDays === 0 ? "اليوم!" : `مضى ${Math.abs(diffDays)} يوم`;
                return `
                  <div class="tbx-kv-item" style="${ev.id === selectedId ? "border-color:var(--accent);background:var(--accent-soft);" : ""}">
                    <button type="button" data-sel="${ev.id}" style="flex:1;border:0;background:transparent;text-align:right;padding:0;">
                      <strong style="display:block;">${h.escape(ev.title)}</strong>
                      <span style="font-size:11.5px;">${ev.dt.replace("T", " · ")} — ${badge}</span>
                    </button>
                    <button type="button" class="tbx-del-btn" data-del="${ev.id}" title="حذف">✕</button>
                  </div>`;
              })
              .join("");
          }

          function updateFeatured() {
            const ev = events.find((e) => e.id === selectedId) || events[0];
            if (!ev) {
              h.q('[data-out="featTitle"]').textContent = "أضف مناسبة جديدة في الأعلى";
              h.q('[data-out="d"]').textContent = "0";
              h.q('[data-out="h"]').textContent = "00";
              h.q('[data-out="m"]').textContent = "00";
              h.q('[data-out="s"]').textContent = "00";
              h.q('[data-out="featDate"]').textContent = "—";
              return;
            }
            selectedId = ev.id;
            const targetMs = new Date(ev.dt).getTime();
            const diff = targetMs - Date.now();
            const absSec = Math.floor(Math.abs(diff) / 1000);
            const d = Math.floor(absSec / 86400);
            const hr = Math.floor((absSec % 86400) / 3600);
            const min = Math.floor((absSec % 3600) / 60);
            const sec = absSec % 60;

            h.q('[data-out="featTitle"]').textContent = diff >= 0 ? ev.title : `${ev.title} (مضى عليها)`;
            h.q('[data-out="d"]').textContent = String(d);
            h.q('[data-out="h"]').textContent = pad2(hr);
            h.q('[data-out="m"]').textContent = pad2(min);
            h.q('[data-out="s"]').textContent = pad2(sec);
            h.q('[data-out="featDate"]').textContent = new Intl.DateTimeFormat("ar-IQ", {
              dateStyle: "full",
              timeStyle: "short"
            }).format(new Date(ev.dt));
          }

          h.q('[data-act="add"]').addEventListener("click", () => {
            const title = h.q('[data-f="title"]').value.trim();
            const dt = h.q('[data-f="dt"]').value;
            if (!title || !dt) {
              h.toast("يرجى كتابة اسم المناسبة وتحديد التاريخ");
              return;
            }
            const item = { id: Date.now(), title, dt };
            events.unshift(item);
            selectedId = item.id;
            save();
            h.q('[data-f="title"]').value = "";
            renderList();
            updateFeatured();
            h.toast("تم حفظ المناسبة بنجاح ✅");
          });

          h.q('[data-out="list"]').addEventListener("click", (e) => {
            const del = e.target.closest("[data-del]");
            if (del) {
              const id = Number(del.dataset.del);
              events = events.filter((ev) => ev.id !== id);
              save();
              renderList();
              updateFeatured();
              return;
            }
            const sel = e.target.closest("[data-sel]");
            if (sel) {
              selectedId = Number(sel.dataset.sel);
              renderList();
              updateFeatured();
            }
          });

          renderList();
          updateFeatured();
          setInterval(() => {
            if (!root.hidden) updateFeatured();
          }, 1000);
        }
      },

      /* 32. محوّل التاريخ الهجري والميلادي */
      {
        id: "hijri-conv",
        title: "محوّل التاريخ الهجري والميلادي",
        shortTitle: "تحويل الهجري والميلادي",
        subtitle: "حوّل بدقة بين التقويمين الهجري والميلادي مع إظهار اليوم وخيار تعديل الرؤية",
        keywords: "هجري ميلادي تاريخ تقويم رمضان محرم تحويل يوم",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="g2h">ميلادي ← هجري</button>
            <button type="button" class="sub-tab" data-st="h2g">هجري ← ميلادي</button>
          </div>

          <div class="card" data-sp="g2h">
            <div class="input-grid">
              <div class="field">
                <label>التاريخ الميلادي</label>
                <input type="date" data-f="gDate">
              </div>
              <div class="field">
                <label>تعديل رؤية الهلال (أيام)</label>
                <select data-f="adj">
                  <option value="-2">−2 يوم</option>
                  <option value="-1">−1 يوم</option>
                  <option value="0" selected>0 (قياسي)</option>
                  <option value="1">+1 يوم</option>
                  <option value="2">+2 يوم</option>
                </select>
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">التاريخ الهجري المقابل</span>
              <strong class="hero-value hero-sm" data-out="hFull">—</strong>
              <div class="hero-sub-grid">
                <div><small>بصيغة رقمية</small><b data-out="hNum" dir="ltr">—</b></div>
                <div><small>يوم الأسبوع</small><b data-out="gDay">—</b></div>
              </div>
            </div>
          </div>

          <div class="card" data-sp="h2g" hidden>
            <div class="input-grid three-cols">
              <div class="field">
                <label>اليوم (1–30)</label>
                <input type="number" data-f="hd" inputmode="numeric" value="1" min="1" max="30">
              </div>
              <div class="field">
                <label>الشهر الهجري</label>
                <select data-f="hm"></select>
              </div>
              <div class="field">
                <label>السنة الهجرية</label>
                <input type="number" data-f="hy" inputmode="numeric" value="1448" min="1" max="2000">
              </div>
            </div>

            <div class="hero-result-box">
              <span class="hero-label">التاريخ الميلادي المقابل</span>
              <strong class="hero-value hero-sm" data-out="gFull">—</strong>
              <div class="hero-sub-grid">
                <div><small>بصيغة رقمية</small><b data-out="gNum" dir="ltr">—</b></div>
                <div><small>يوم الأسبوع</small><b data-out="hDay">—</b></div>
              </div>
            </div>
          </div>
        `,
        init(root, h) {
          const hmSel = h.q('[data-f="hm"]');
          hmSel.innerHTML = HIJRI_MONTHS.map((name, idx) => `<option value="${idx + 1}">${idx + 1} — ${name}</option>`).join("");
          hmSel.value = "9"; // رمضان افتراضياً

          const now = new Date();
          h.q('[data-f="gDate"]').value = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

          function calcG2H() {
            const val = h.q('[data-f="gDate"]').value;
            if (!val) return;
            const [y, m, d] = val.split("-").map(Number);
            const adj = Number(h.q('[data-f="adj"]').value) || 0;
            const jdn = gregToJdn(y, m, d);
            const hij = jdnToHijri(jdn + adj);
            const wd = WEEKDAYS_AR[((jdn % 7) + 7) % 7];

            h.q('[data-out="hFull"]').textContent = `${hij.day} ${HIJRI_MONTHS[hij.month - 1] || ""} ${hij.year} هـ`;
            h.q('[data-out="hNum"]').textContent = `${hij.year}/${pad2(hij.month)}/${pad2(hij.day)}`;
            h.q('[data-out="gDay"]').textContent = wd;
          }

          function calcH2G() {
            const hd = Math.max(1, Math.min(30, Math.floor(h.num('[data-f="hd"]', 1))));
            const hm = Math.max(1, Math.min(12, Math.floor(h.num('[data-f="hm"]', 1))));
            const hy = Math.max(1, Math.floor(h.num('[data-f="hy"]', 1448)));
            const jdn = hijriToJdn(hy, hm, hd);
            const g = jdnToGreg(jdn);
            const wd = WEEKDAYS_AR[((jdn % 7) + 7) % 7];

            h.q('[data-out="gFull"]').textContent = `${g.day} ${GREG_MONTHS[g.month - 1] || ""} ${g.year} م`;
            h.q('[data-out="gNum"]').textContent = `${g.year}-${pad2(g.month)}-${pad2(g.day)}`;
            h.q('[data-out="hDay"]').textContent = wd;
          }

          h.on('[data-f="gDate"], [data-f="adj"]', "input change", calcG2H);
          h.on('[data-f="hd"], [data-f="hm"], [data-f="hy"]', "input change", calcH2G);

          calcG2H();
          calcH2G();
        }
      },

      /* 33. حاسبة دورات النوم المثالية */
      {
        id: "sleep-cycles",
        title: "حاسبة دورات النوم المثالية",
        shortTitle: "حاسبة دورات النوم",
        subtitle: "احسب أفضل أوقات النوم أو الاستيقاظ وفق دورات الـ 90 دقيقة لتصحو بنشاط",
        keywords: "نوم استيقاظ دورات 90 دقيقة راحة منبه صباح ليل",
        html: `
          <div class="sub-tabs">
            <button type="button" class="sub-tab active" data-st="wake">أريد الاستيقاظ الساعة...</button>
            <button type="button" class="sub-tab" data-st="sleep">سأنام الساعة...</button>
          </div>

          <div class="card" data-sp="wake">
            <div class="input-grid">
              <div class="field">
                <label>وقت الاستيقاظ المطلوب</label>
                <input type="time" data-f="wakeTime" value="07:00">
              </div>
              <div class="field">
                <label>الوقت اللازم لتغفو (بالدقائق)</label>
                <input type="number" data-f="latency1" inputmode="numeric" value="15" min="0" max="60">
              </div>
            </div>

            <div class="section-divider"><span>أفضل أوقات الذهاب للنوم</span></div>
            <div class="tbx-kv-list" data-out="bedList"></div>
          </div>

          <div class="card" data-sp="sleep" hidden>
            <div class="input-grid">
              <div class="field">
                <label>وقت الذهاب للنوم</label>
                <input type="time" data-f="sleepTime" value="23:00">
              </div>
              <div class="field">
                <label>الوقت اللازم لتغفو (بالدقائق)</label>
                <input type="number" data-f="latency2" inputmode="numeric" value="15" min="0" max="60">
              </div>
            </div>

            <div class="tbx-actions" style="margin-top:4px;margin-bottom:10px;">
              <button type="button" class="tbx-btn tbx-btn-sm tbx-btn-primary" data-act="now">🌙 استخدام الوقت الآن</button>
            </div>

            <div class="section-divider"><span>أفضل أوقات ضبط المنبّه للاستيقاظ</span></div>
            <div class="tbx-kv-list" data-out="wakeList"></div>
          </div>
        `,
        init(root, h) {
          const cycles = [
            { c: 6, label: "6 دورات (9 ساعات) — مثالي للراحة العميقة", best: true },
            { c: 5, label: "5 دورات (7.5 ساعة) — الأنسب والأكثر توصية ⭐", best: true },
            { c: 4, label: "4 دورات (6 ساعات) — كافٍ مؤقتاً", best: false },
            { c: 3, label: "3 دورات (4.5 ساعة) — نوم قصير", best: false }
          ];

          function fmtClock(totalMins) {
            const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
            const hh24 = Math.floor(m / 60);
            const mm = m % 60;
            const period = hh24 >= 12 ? "م" : "ص";
            const hh12 = hh24 % 12 || 12;
            return `${pad2(hh12)}:${pad2(mm)} ${period}`;
          }

          function parseT(str) {
            const [hh, mm] = (str || "07:00").split(":").map(Number);
            return hh * 60 + mm;
          }

          function renderWakeMode() {
            const wakeM = parseT(h.q('[data-f="wakeTime"]').value);
            const lat = Math.max(0, h.num('[data-f="latency1"]', 15));

            h.q('[data-out="bedList"]').innerHTML = cycles
              .map((item) => {
                const bedM = wakeM - item.c * 90 - lat;
                return `
                  <div class="tbx-kv-item" style="${item.best ? "border-color:var(--green);background:var(--green-soft);" : ""}">
                    <span>${item.label}</span>
                    <strong style="font-size:16px;color:${item.best ? "var(--green)" : "var(--text)"};">${fmtClock(bedM)}</strong>
                  </div>`;
              })
              .join("");
          }

          function renderSleepMode() {
            const sleepM = parseT(h.q('[data-f="sleepTime"]').value);
            const lat = Math.max(0, h.num('[data-f="latency2"]', 15));

            h.q('[data-out="wakeList"]').innerHTML = [...cycles]
              .reverse()
              .map((item) => {
                const wakeM = sleepM + lat + item.c * 90;
                return `
                  <div class="tbx-kv-item" style="${item.best ? "border-color:var(--green);background:var(--green-soft);" : ""}">
                    <span>${item.label}</span>
                    <strong style="font-size:16px;color:${item.best ? "var(--green)" : "var(--text)"};">${fmtClock(wakeM)}</strong>
                  </div>`;
              })
              .join("");
          }

          h.on('[data-f="wakeTime"], [data-f="latency1"]', "input change", renderWakeMode);
          h.on('[data-f="sleepTime"], [data-f="latency2"]', "input change", renderSleepMode);

          h.q('[data-act="now"]').addEventListener("click", () => {
            const d = new Date();
            h.q('[data-f="sleepTime"]').value = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
            renderSleepMode();
          });

          renderWakeMode();
          renderSleepMode();
        }
      }
    ]
  });
})();