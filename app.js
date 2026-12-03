/* =========================================================
   🧰 المحرك الرئيسي — صندوق الأدوات (My Toolbox Pro)
   ========================================================= */

(function () {
  const STORAGE_KEYS = {
    theme: "toolboxTheme",
    lastTool: "toolboxLastTool",
    stdHistory: "toolboxStdHistory",
    rates: "toolboxCurrencyRates"
  };

  const $ = (id) => document.getElementById(id);

  let activeToolId = "calc-standard";
  let toastTimer = null;

  // =========================================================
  // دوال التنسيق والمساعدة العامة
  // =========================================================

  function fmt(num, maxDecimals = 2) {
    if (!Number.isFinite(num)) return "—";
    if (Object.is(num, -0) || Math.abs(num) < 1e-11) num = 0;
    const clean = Number(num.toPrecision(12));
    return clean.toLocaleString("en-US", { maximumFractionDigits: maxDecimals });
  }

  function fmtMoney(num, currency = "د.ع", decimals = 0) {
    if (!Number.isFinite(num)) return "—";
    const val = decimals === 0 ? Math.round(num) : num;
    return `${fmt(val, decimals)} ${currency}`;
  }

  function numVal(id) {
    const el = $(id);
    if (!el) return 0;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : 0;
  }

  function showToast(msg) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(String(text));
      showToast("تم نسخ الناتج بنجاح 📋");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = String(text);
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("تم نسخ الناتج بنجاح 📋");
    }
  }

  // =========================================================
  // أنيميشن الضغط الفوري ومنع التكبير عند اللمس السريع
  // =========================================================

  function triggerKeyPress(btn) {
    if (!btn) return;
    btn.classList.remove("is-pressed");
    void btn.offsetWidth; // إعادة تفعيل الأنيميشن فوراً حتى مع الضغط المتتالي السريع
    btn.classList.add("is-pressed");

    clearTimeout(btn._pressTimer);
    btn._pressTimer = setTimeout(() => {
      btn.classList.remove("is-pressed");
    }, 220);

    if (navigator.vibrate) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
  }

  function bindFastKeypad(keypadEl, attrName, onKey) {
    if (!keypadEl) return;

    const activeTouches = new Map();
    let lastTouchTime = 0;

    keypadEl.addEventListener(
      "touchstart",
      (e) => {
        for (const touch of e.changedTouches) {
          const btn = touch.target?.closest?.(`[${attrName}]`);
          if (!btn) continue;
          activeTouches.set(touch.identifier, {
            btn,
            x: touch.clientX,
            y: touch.clientY
          });
          triggerKeyPress(btn);
        }
      },
      { passive: true }
    );

    keypadEl.addEventListener(
      "touchmove",
      (e) => {
        for (const touch of e.changedTouches) {
          const entry = activeTouches.get(touch.identifier);
          if (!entry) continue;
          const dx = Math.abs(touch.clientX - entry.x);
          const dy = Math.abs(touch.clientY - entry.y);
          if (dx > 12 || dy > 12) {
            activeTouches.delete(touch.identifier);
          }
        }
      },
      { passive: true }
    );

    keypadEl.addEventListener(
      "touchend",
      (e) => {
        let handled = false;
        for (const touch of e.changedTouches) {
          const entry = activeTouches.get(touch.identifier);
          if (!entry) continue;
          activeTouches.delete(touch.identifier);
          handled = true;
          onKey(entry.btn.getAttribute(attrName), entry.btn);
        }
        if (handled) {
          // يمنع Double-Tap Zoom على Safari ويلغي حدث click المتأخر لمنع التكرار
          if (e.cancelable) e.preventDefault();
          lastTouchTime = Date.now();
        }
      },
      { passive: false }
    );

    keypadEl.addEventListener("touchcancel", (e) => {
      for (const touch of e.changedTouches) {
        activeTouches.delete(touch.identifier);
      }
    });

    keypadEl.addEventListener("click", (e) => {
      if (Date.now() - lastTouchTime < 500) return;
      const btn = e.target.closest(`[${attrName}]`);
      if (!btn) return;
      triggerKeyPress(btn);
      onKey(btn.getAttribute(attrName), btn);
    });
  }

  function initTouchZoomGuards() {
    // منع تكبير اللمس المزدوج أو القرص على أزرار التطبيق في Safari
    document.addEventListener(
      "gesturestart",
      (e) => {
        if (e.cancelable) e.preventDefault();
      },
      { passive: false }
    );

    document.addEventListener(
      "dblclick",
      (e) => {
        if (e.target.closest("button, .calc-card")) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  // =========================================================
  // بيانات عناوين وتصنيفات الأدوات
  // =========================================================

  const TOOL_META = {
    "calc-standard": { title: "الآلة الحاسبة القياسية", category: "الأساسيات" },
    "calc-scientific": { title: "الآلة الحاسبة العلمية", category: "الأساسيات" },
    "weight-price": { title: "سعر الغرام والكيلو", category: "التسوق والمال" },
    "percentage": { title: "حاسبة النسب المئوية", category: "التسوق والمال" },
    "discount": { title: "الخصومات والسعر قبل/بعد", category: "التسوق والمال" },
    "currency": { title: "محوّل العملات", category: "التسوق والمال" },
    "split-bill": { title: "تقسيم مبلغ بين أشخاص", category: "التسوق والمال" },
    "profit": { title: "هامش الربح والتسعير", category: "التسوق والمال" },
    "loan": { title: "حاسبة الأقساط والقروض", category: "التسوق والمال" },
    "conv-weight": { title: "محوّل الوزن", category: "التحويلات الفورية" },
    "conv-length": { title: "محوّل الطول والمسافة", category: "التحويلات الفورية" },
    "conv-volume": { title: "محوّل الحجم والسعة", category: "التحويلات الفورية" },
    "conv-time": { title: "محوّل الوقت", category: "التحويلات الفورية" },
    "conv-temp": { title: "محوّل درجة الحرارة", category: "التحويلات الفورية" },
    "conv-area": { title: "محوّل المساحة", category: "التحويلات الفورية" },
    "conv-speed": { title: "محوّل السرعة", category: "التحويلات الفورية" },
    "conv-data": { title: "محوّل سعة التخزين", category: "التحويلات الفورية" },
    "age-date": { title: "حساب العمر وتاريخين", category: "الوقت والتاريخ" },
    "time-diff": { title: "الوقت بين ساعتين", category: "الوقت والتاريخ" },
    "room-area": { title: "مساحة الغرفة والمواد", category: "المنزل والصحة" },
    "bmi-health": { title: "حاسبة الصحة و BMI", category: "المنزل والصحة" },
    "fuel-trip": { title: "الوقود وتكلفة الرحلة", category: "المنزل والصحة" },
    "electricity": { title: "الكهرباء والأمبيرات", category: "المنزل والصحة" }
  };

  // =========================================================
  // المظهر (الداكن / الفاتح)
  // =========================================================

  function applyTheme(theme) {
    const isLight = theme === "light";
    document.documentElement.dataset.theme = isLight ? "light" : "dark";
    const icon = $("themeIcon");
    if (icon) icon.textContent = isLight ? "☀" : "🌙";

    const metaColor = document.querySelector('meta[name="theme-color"]');
    if (metaColor) metaColor.content = isLight ? "#f1f4fb" : "#0b0d14";

    try {
      localStorage.setItem(STORAGE_KEYS.theme, isLight ? "light" : "dark");
    } catch {}
  }

  function initTheme() {
    let saved = "dark";
    try {
      saved = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
    } catch {}
    applyTheme(saved);

    $("themeToggle")?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
    });
  }

  // =========================================================
  // القائمة الجانبية والتنقل بين الأدوات
  // =========================================================

  function openDrawer() {
    $("drawer")?.classList.add("open");
    if ($("drawerBackdrop")) $("drawerBackdrop").hidden = false;
  }

  function closeDrawer() {
    $("drawer")?.classList.remove("open");
    if ($("drawerBackdrop")) $("drawerBackdrop").hidden = true;
  }

  function switchTool(toolId, saveState = true) {
    if (!TOOL_META[toolId]) toolId = "calc-standard";
    activeToolId = toolId;

    document.querySelectorAll(".tool-view").forEach((sec) => {
      sec.hidden = sec.dataset.tool !== toolId;
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.target === toolId);
    });

    document.querySelectorAll(".quick-pill").forEach((btn) => {
      const isActive = btn.dataset.target === toolId;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });

    const meta = TOOL_META[toolId];
    if ($("currentToolTitle")) $("currentToolTitle").textContent = meta.title;
    if ($("currentToolCategory")) $("currentToolCategory").textContent = meta.category;

    if (saveState) {
      try {
        localStorage.setItem(STORAGE_KEYS.lastTool, toolId);
      } catch {}
    }

    closeDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initNavigation() {
    $("menuToggleBtn")?.addEventListener("click", openDrawer);
    $("closeDrawerBtn")?.addEventListener("click", closeDrawer);
    $("drawerBackdrop")?.addEventListener("click", closeDrawer);

    document.querySelectorAll("[data-toggle-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        btn.closest(".nav-group")?.classList.toggle("open");
      });
    });

    document.querySelectorAll(".nav-item, .quick-pill").forEach((btn) => {
      btn.addEventListener("click", () => switchTool(btn.dataset.target));
    });

    // البحث داخل القائمة الجانبية
    $("toolSearchInput")?.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll(".nav-group").forEach((group) => {
        let visibleCount = 0;
        group.querySelectorAll(".nav-item").forEach((item) => {
          const text = `${item.textContent} ${item.dataset.keywords || ""}`.toLowerCase();
          const match = !q || text.includes(q);
          item.hidden = !match;
          if (match) visibleCount++;
        });
        group.hidden = visibleCount === 0;
        if (q && visibleCount > 0) group.classList.add("open");
      });
    });

    // أزرار دليل المساعدة
    $("openGuideBtn")?.addEventListener("click", () => {
      window.ToolboxGuide?.open(activeToolId, false);
    });

    $("openFullGuideBtn")?.addEventListener("click", () => {
      closeDrawer();
      window.ToolboxGuide?.open(activeToolId, true);
    });

    document.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        window.ToolboxGuide?.open(btn.dataset.guide, false);
      });
    });

    // استعادة آخر أداة مفتوحة
    let last = "calc-standard";
    try {
      last = localStorage.getItem(STORAGE_KEYS.lastTool) || "calc-standard";
    } catch {}
    switchTool(last, false);
  }

  // =========================================================
  // تفعيل التبويبات الفرعية المشتركة
  // =========================================================

  function setupSubTabs(attrName, paneClass, prefix) {
    const buttons = document.querySelectorAll(`[data-${attrName}]`);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute(`data-${attrName}`);
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(`.${paneClass}`).forEach((pane) => {
          pane.hidden = pane.id !== `${prefix}-${key}`;
        });
      });
    });
  }

  // =========================================================
  // 1. الآلة الحاسبة القياسية (Standard Calculator)
  // =========================================================

  const stdCalc = {
    expr: "",
    justEvaluated: false,
    history: []
  };

  function loadStdHistory() {
    try {
      stdCalc.history = JSON.parse(localStorage.getItem(STORAGE_KEYS.stdHistory)) || [];
    } catch {
      stdCalc.history = [];
    }
    renderStdHistory();
  }

  function saveStdHistory() {
    try {
      localStorage.setItem(STORAGE_KEYS.stdHistory, JSON.stringify(stdCalc.history.slice(0, 25)));
    } catch {}
    renderStdHistory();
  }

  function renderStdHistory() {
    const listEl = $("stdHistoryList");
    const countEl = $("stdHistoryCount");
    if (countEl) countEl.textContent = String(stdCalc.history.length);
    if (!listEl) return;

    if (stdCalc.history.length === 0) {
      listEl.innerHTML = `<div style="text-align:center;font-size:12px;color:var(--muted);padding:10px;">لا توجد عمليات محفوظة بعد</div>`;
      return;
    }

    listEl.innerHTML = stdCalc.history
      .map(
        (h, i) => `
        <button type="button" class="history-row" data-hist-idx="${i}">
          <span>${h.prettyExpr}</span>
          <strong>= ${h.prettyRes}</strong>
        </button>`
      )
      .join("");
  }

  function formatPrettyExpr(raw) {
    return raw.replace(/\*/g, " × ").replace(/\//g, " ÷ ").replace(/\+/g, " + ").replace(/(?<!e)-/g, " − ");
  }

  function evalSafeBasic(expression) {
    if (!expression) return 0;
    let clean = expression.replace(/[^0-9+\-*/.%()]/g, "");
    clean = clean.replace(/[+\-*/.]+$/, "");
    if (!clean) return 0;
    clean = clean.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
    const fn = new Function(`"use strict"; return (${clean});`);
    const result = fn();
    if (!Number.isFinite(result)) throw new Error("Invalid");
    return Number(result.toPrecision(12));
  }

  function updateStdDisplay(preview = true) {
    const exprEl = $("stdExpression");
    const resEl = $("stdResult");
    if (!exprEl || !resEl) return;

    exprEl.textContent = stdCalc.expr ? formatPrettyExpr(stdCalc.expr) : "0";

    if (!stdCalc.expr) {
      resEl.textContent = "0";
      return;
    }

    if (preview) {
      try {
        const val = evalSafeBasic(stdCalc.expr);
        resEl.textContent = fmt(val, 8);
      } catch {
        // إبقاء النتيجة كما هي أثناء كتابة المعادلة
      }
    }
  }

  function handleStdInput(key) {
    const ops = ["+", "-", "*", "/"];

    if (key === "clear") {
      stdCalc.expr = "";
      stdCalc.justEvaluated = false;
      updateStdDisplay();
      return;
    }

    if (key === "back") {
      if (stdCalc.justEvaluated) {
        stdCalc.expr = "";
        stdCalc.justEvaluated = false;
      } else {
        stdCalc.expr = stdCalc.expr.slice(0, -1);
      }
      updateStdDisplay();
      return;
    }

    if (key === "sign") {
      if (!stdCalc.expr) return;
      try {
        const val = evalSafeBasic(stdCalc.expr);
        stdCalc.expr = String(-val);
        stdCalc.justEvaluated = false;
        updateStdDisplay();
      } catch {}
      return;
    }

    if (key === "percent") {
      if (!stdCalc.expr) return;
      const match = stdCalc.expr.match(/(\d+(?:\.\d+)?)$/);
      if (match) {
        const num = parseFloat(match[1]) / 100;
        stdCalc.expr = stdCalc.expr.slice(0, -match[1].length) + String(num);
        updateStdDisplay();
      }
      return;
    }

    if (key === "=") {
      if (!stdCalc.expr) return;
      try {
        const prettyExpr = formatPrettyExpr(stdCalc.expr);
        const result = evalSafeBasic(stdCalc.expr);
        const prettyRes = fmt(result, 10);

        $("stdExpression").textContent = `${prettyExpr} =`;
        $("stdResult").textContent = prettyRes;

        stdCalc.history.unshift({ rawRes: String(result), prettyExpr, prettyRes });
        saveStdHistory();

        stdCalc.expr = String(result);
        stdCalc.justEvaluated = true;
      } catch {
        $("stdResult").textContent = "خطأ";
        stdCalc.expr = "";
      }
      return;
    }

    // إدخال عملية
    if (ops.includes(key)) {
      stdCalc.justEvaluated = false;
      if (!stdCalc.expr && key !== "-") return;
      const last = stdCalc.expr.slice(-1);
      if (ops.includes(last)) {
        stdCalc.expr = stdCalc.expr.slice(0, -1) + key;
      } else {
        stdCalc.expr += key;
      }
      updateStdDisplay();
      return;
    }

    // إدخال نقطة عشرية
    if (key === ".") {
      if (stdCalc.justEvaluated) {
        stdCalc.expr = "0.";
        stdCalc.justEvaluated = false;
        updateStdDisplay();
        return;
      }
      const parts = stdCalc.expr.split(/[+\-*/]/);
      const currentNum = parts[parts.length - 1];
      if (currentNum.includes(".")) return;
      stdCalc.expr += currentNum === "" ? "0." : ".";
      updateStdDisplay();
      return;
    }

    // إدخال رقم
    if (stdCalc.justEvaluated) {
      stdCalc.expr = key;
      stdCalc.justEvaluated = false;
    } else {
      stdCalc.expr += key;
    }
    updateStdDisplay();
  }

  function initStandardCalc() {
    loadStdHistory();

    bindFastKeypad($("stdKeypad"), "data-std", (key) => {
      handleStdInput(key);
    });

    $("toggleStdHistoryBtn")?.addEventListener("click", () => {
      const d = $("stdHistoryDrawer");
      if (d) d.hidden = !d.hidden;
    });

    $("clearStdHistoryBtn")?.addEventListener("click", () => {
      stdCalc.history = [];
      saveStdHistory();
      showToast("تم مسح سجل العمليات");
    });

    $("stdHistoryList")?.addEventListener("click", (e) => {
      const row = e.target.closest("[data-hist-idx]");
      if (!row) return;
      const item = stdCalc.history[Number(row.dataset.histIdx)];
      if (!item) return;
      stdCalc.expr = item.rawRes;
      stdCalc.justEvaluated = false;
      updateStdDisplay();
      $("stdHistoryDrawer").hidden = true;
    });

    $("copyStdResultBtn")?.addEventListener("click", () => {
      copyText($("stdResult")?.textContent || "0");
    });

    // دعم لوحة المفاتيح للكمبيوتر مع تشغيل أنيميشن الزر المطابق
    document.addEventListener("keydown", (e) => {
      if (activeToolId !== "calc-standard") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      if (document.querySelector("dialog[open]")) return;

      let mapped = null;
      if (/^[0-9.]$/.test(e.key)) mapped = e.key;
      else if (["+", "-", "*", "/"].includes(e.key)) mapped = e.key;
      else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        mapped = "=";
      } else if (e.key === "Backspace") mapped = "back";
      else if (e.key === "Escape") mapped = "clear";
      else if (e.key === "%") mapped = "percent";

      if (mapped !== null) {
        const keyBtn = $("stdKeypad")?.querySelector(`[data-std="${mapped}"]`);
        triggerKeyPress(keyBtn);
        handleStdInput(mapped);
      }
    });
  }

  // =========================================================
  // 2. الآلة الحاسبة العلمية (Scientific Calculator)
  // =========================================================

  const sciCalc = {
    expr: "",
    isDeg: true,
    justEvaluated: false
  };

  function factorial(n) {
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n) || n > 170) {
      throw new Error("Invalid factorial");
    }
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  function evalScientific(rawExpr, isDeg) {
    if (!rawExpr) return 0;

    let expr = rawExpr.trim();
    const openCount = (expr.match(/\(/g) || []).length;
    const closeCount = (expr.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      expr += ")".repeat(openCount - closeCount);
    }

    expr = expr
      .replace(/(\d|\))(?=(sin|cos|tan|log|ln|sqrt|abs|pi|e|\())/g, "$1*")
      .replace(/(pi|e)(?=(\d|\())/g, "$1*")
      .replace(/\bpi\b/g, "Math.PI")
      .replace(/\be\b/g, "Math.E");

    expr = expr.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
    expr = expr.replace(/(\d+(?:\.\d+)?|\([^()]+\))!/g, "_fact($1)");
    expr = expr.replace(/\^/g, "**");

    expr = expr
      .replace(/\bsin\(/g, "_sin(")
      .replace(/\bcos\(/g, "_cos(")
      .replace(/\btan\(/g, "_tan(")
      .replace(/\blog\(/g, "Math.log10(")
      .replace(/\bln\(/g, "Math.log(")
      .replace(/\bsqrt\(/g, "Math.sqrt(")
      .replace(/\babs\(/g, "Math.abs(");

    const toRad = (x) => (isDeg ? (x * Math.PI) / 180 : x);
    const _sin = (x) => {
      const r = Math.sin(toRad(x));
      return Math.abs(r) < 1e-12 ? 0 : r;
    };
    const _cos = (x) => {
      const r = Math.cos(toRad(x));
      return Math.abs(r) < 1e-12 ? 0 : r;
    };
    const _tan = (x) => {
      if (isDeg && Math.abs(x % 180) === 90) throw new Error("Undefined");
      const r = Math.tan(toRad(x));
      return Math.abs(r) < 1e-12 ? 0 : r;
    };

    const evaluator = new Function(
      "_sin",
      "_cos",
      "_tan",
      "_fact",
      `"use strict"; return (${expr});`
    );

    const out = evaluator(_sin, _cos, _tan, factorial);
    if (!Number.isFinite(out)) throw new Error("Math Error");
    return Number(out.toPrecision(12));
  }

  function updateSciDisplay() {
    const pretty = (sciCalc.expr || "0")
      .replace(/\*/g, "×")
      .replace(/\//g, "÷")
      .replace(/pi/g, "π")
      .replace(/sqrt\(/g, "√(");
    if ($("sciExpression")) $("sciExpression").textContent = pretty;
  }

  function handleSciInput(val) {
    if (val === "clear") {
      sciCalc.expr = "";
      sciCalc.justEvaluated = false;
      $("sciExpression").textContent = "0";
      $("sciResult").textContent = "0";
      return;
    }

    if (val === "back") {
      sciCalc.expr = sciCalc.expr.slice(0, -1);
      sciCalc.justEvaluated = false;
      updateSciDisplay();
      return;
    }

    if (val === "=") {
      if (!sciCalc.expr) return;
      try {
        const res = evalScientific(sciCalc.expr, sciCalc.isDeg);
        $("sciResult").textContent = fmt(res, 10);
        sciCalc.expr = String(res);
        sciCalc.justEvaluated = true;
      } catch {
        $("sciResult").textContent = "خطأ رياضي";
        sciCalc.justEvaluated = true;
      }
      return;
    }

    const isOp = ["+", "-", "*", "/", "^", "^2", "%", "!"].includes(val);
    if (sciCalc.justEvaluated && !isOp) {
      sciCalc.expr = val;
      sciCalc.justEvaluated = false;
    } else {
      sciCalc.expr += val;
      sciCalc.justEvaluated = false;
    }

    updateSciDisplay();
  }

  function initScientificCalc() {
    $("sciAngleModeBtn")?.addEventListener("click", () => {
      sciCalc.isDeg = !sciCalc.isDeg;
      $("sciAngleModeBtn").textContent = `الزاوية: ${sciCalc.isDeg ? "DEG" : "RAD"}`;
      showToast(sciCalc.isDeg ? "تم التحويل إلى الدرجات (DEG)" : "تم التحويل إلى الراديان (RAD)");
    });

    $("copySciResultBtn")?.addEventListener("click", () => {
      copyText($("sciResult")?.textContent || "0");
    });

    bindFastKeypad($("sciKeypad"), "data-sci", (val) => {
      handleSciInput(val);
    });
  }

  // =========================================================
  // 3. حاسبة سعر الغرام والكيلو (+ مقارنة الأوفر)
  // =========================================================

  function calcWeightPrice() {
    // الوضع 1: من الوزن إلى السعر
    const kiloPrice = numVal("wpKiloPrice");
    const weightVal = numVal("wpWeightVal");
    const unit = $("wpWeightUnit")?.value || "g";
    const grams = unit === "kg" ? weightVal * 1000 : weightVal;
    const perGram = kiloPrice / 1000;
    const price = perGram * grams;

    $("wpPriceOut").textContent = fmtMoney(price);
    $("wpPerGramOut").textContent = `${fmt(perGram, 2)} د.ع`;
    $("wpPer100Out").textContent = fmtMoney(perGram * 100);
    $("wpQuarterOut").textContent = fmtMoney(kiloPrice * 0.25);
    $("wpHalfOut").textContent = fmtMoney(kiloPrice * 0.5);

    // الوضع 2: من المبلغ إلى الوزن
    const revKilo = numVal("wpRevKiloPrice");
    const budget = numVal("wpBudget");
    if (revKilo > 0) {
      const boughtGrams = (budget / revKilo) * 1000;
      const boughtKilos = boughtGrams / 1000;
      const pct = (boughtGrams / 1000) * 100;
      $("wpGramsOut").textContent = `${fmt(boughtGrams, 1)} غرام`;
      $("wpKilosOut").textContent = `${fmt(boughtKilos, 3)} كغم`;
      $("wpPercentKiloOut").textContent = `${fmt(pct, 1)}%`;
    } else {
      $("wpGramsOut").textContent = "0 غرام";
      $("wpKilosOut").textContent = "0 كغم";
      $("wpPercentKiloOut").textContent = "0%";
    }

    // الوضع 3: مقارنة أيهما أوفر
    const pA = numVal("cmpPriceA");
    const wA = numVal("cmpWeightA");
    const pB = numVal("cmpPriceB");
    const wB = numVal("cmpWeightB");

    const boxA = $("cmpPriceA")?.closest(".compare-box");
    const boxB = $("cmpPriceB")?.closest(".compare-box");
    boxA?.classList.remove("winner");
    boxB?.classList.remove("winner");

    const kA = wA > 0 ? (pA / wA) * 1000 : 0;
    const kB = wB > 0 ? (pB / wB) * 1000 : 0;

    $("cmpKiloA").textContent = kA > 0 ? fmtMoney(kA) : "—";
    $("cmpKiloB").textContent = kB > 0 ? fmtMoney(kB) : "—";

    if (kA > 0 && kB > 0) {
      if (Math.abs(kA - kB) < 0.01) {
        $("cmpVerdictOut").textContent = "السعران متساويان تماماً";
        $("cmpDetailOut").textContent = "كلا المنتجين يعطيان نفس السعر للكيلوغرام الواحد.";
      } else if (kA < kB) {
        const savePct = ((kB - kA) / kB) * 100;
        boxA?.classList.add("winner");
        $("cmpVerdictOut").textContent = "✅ المنتج الأول (أ) أوفر!";
        $("cmpDetailOut").textContent = `توفّر ${fmtMoney(kB - kA)} في كل كيلو (أوفر بنسبة ${fmt(savePct, 1)}%)`;
      } else {
        const savePct = ((kA - kB) / kA) * 100;
        boxB?.classList.add("winner");
        $("cmpVerdictOut").textContent = "✅ المنتج الثاني (ب) أوفر!";
        $("cmpDetailOut").textContent = `توفّر ${fmtMoney(kA - kB)} في كل كيلو (أوفر بنسبة ${fmt(savePct, 1)}%)`;
      }
    } else {
      $("cmpVerdictOut").textContent = "أدخل سعر ووزن المنتجين";
      $("cmpDetailOut").textContent = "سيتم توحيد السعر لكل كيلوغرام للمقارنة العادلة.";
    }
  }

  function initWeightPrice() {
    setupSubTabs("wp-tab", "wp-pane", "wp-pane");

    [
      "wpKiloPrice",
      "wpWeightVal",
      "wpWeightUnit",
      "wpRevKiloPrice",
      "wpBudget",
      "cmpPriceA",
      "cmpWeightA",
      "cmpPriceB",
      "cmpWeightB"
    ].forEach((id) => {
      $(id)?.addEventListener("input", calcWeightPrice);
      $(id)?.addEventListener("change", calcWeightPrice);
    });

    document.querySelectorAll("[data-wp-gram]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("wpWeightUnit").value = "g";
        $("wpWeightVal").value = btn.dataset.wpGram;
        calcWeightPrice();
      });
    });

    calcWeightPrice();
  }

  // =========================================================
  // 4. حاسبة النسب المئوية الشاملة
  // =========================================================

  function calcPercentages() {
    const r1 = numVal("pct1Rate");
    const b1 = numVal("pct1Base");
    $("pct1Out").textContent = fmt((r1 / 100) * b1, 2);

    const p2 = numVal("pct2Part");
    const w2 = numVal("pct2Whole");
    $("pct2Out").textContent = w2 !== 0 ? `${fmt((p2 / w2) * 100, 2)}%` : "—";

    const f3 = numVal("pct3From");
    const t3 = numVal("pct3To");
    if (f3 !== 0) {
      const diff = t3 - f3;
      const pct = (diff / Math.abs(f3)) * 100;
      const sign = diff > 0 ? "+" : diff < 0 ? "−" : "";
      const word = diff > 0 ? "زيادة" : diff < 0 ? "نقصان" : "لا يوجد تغيّر";
      $("pct3Out").textContent = `${sign}${fmt(Math.abs(pct), 2)}% (${word} ${fmt(Math.abs(diff), 2)})`;
    } else {
      $("pct3Out").textContent = "—";
    }

    const b4 = numVal("pct4Base");
    const r4 = numVal("pct4Rate");
    const op4 = $("pct4Op")?.value || "add";
    const res4 = op4 === "add" ? b4 * (1 + r4 / 100) : b4 * (1 - r4 / 100);
    $("pct4Out").textContent = fmt(res4, 2);
  }

  function initPercentages() {
    ["pct1Rate", "pct1Base", "pct2Part", "pct2Whole", "pct3From", "pct3To", "pct4Base", "pct4Op", "pct4Rate"].forEach(
      (id) => {
        $(id)?.addEventListener("input", calcPercentages);
        $(id)?.addEventListener("change", calcPercentages);
      }
    );
    calcPercentages();
  }

  // =========================================================
  // 5. حاسبة الخصومات والسعر قبل وبعد
  // =========================================================

  function calcDiscount() {
    const orig = numVal("discOrigPrice");
    const d1 = numVal("discPercent");
    const d2 = numVal("discExtra");
    const tax = numVal("discTax");

    const after1 = orig * (1 - d1 / 100);
    const after2 = after1 * (1 - d2 / 100);
    const finalPrice = after2 * (1 + tax / 100);
    const saved = Math.max(0, orig - after2);
    const effRate = orig > 0 ? (saved / orig) * 100 : 0;

    $("discFinalOut").textContent = fmt(finalPrice, 2);
    $("discSavedOut").textContent = fmt(saved, 2);
    $("discEffRateOut").textContent = `${fmt(effRate, 2)}%`;

    const afterVal = numVal("discAfterPrice");
    const appliedPct = numVal("discAppliedPct");
    if (appliedPct >= 100) {
      $("discBeforeOut").textContent = "نسبة غير صالحة";
      $("discBeforeSavedOut").textContent = "—";
    } else {
      const before = afterVal / (1 - appliedPct / 100);
      $("discBeforeOut").textContent = fmt(before, 2);
      $("discBeforeSavedOut").textContent = fmt(before - afterVal, 2);
    }
  }

  function initDiscount() {
    setupSubTabs("disc-tab", "disc-pane", "disc-pane");

    ["discOrigPrice", "discPercent", "discExtra", "discTax", "discAfterPrice", "discAppliedPct"].forEach((id) => {
      $(id)?.addEventListener("input", calcDiscount);
    });

    document.querySelectorAll("[data-disc-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("discPercent").value = btn.dataset.discPct;
        calcDiscount();
      });
    });

    calcDiscount();
  }

  // =========================================================
  // 6. محوّل العملات (10 عملات مع حفظ الأسعار المعدّلة)
  // =========================================================

  const CURRENCIES = [
    { code: "IQD", name: "دينار عراقي", symbol: "د.ع", flag: "🇮🇶", defaultRate: 1500, decimals: 0 },
    { code: "USD", name: "دولار أمريكي", symbol: "$", flag: "🇺🇸", defaultRate: 1, decimals: 2 },
    { code: "EUR", name: "يورو أوروبي", symbol: "€", flag: "🇪🇺", defaultRate: 0.92, decimals: 2 },
    { code: "GBP", name: "جنيه إسترليني", symbol: "£", flag: "🇬🇧", defaultRate: 0.79, decimals: 2 },
    { code: "AED", name: "درهم إماراتي", symbol: "د.إ", flag: "🇦🇪", defaultRate: 3.6725, decimals: 2 },
    { code: "SAR", name: "ريال سعودي", symbol: "ر.س", flag: "🇸🇦", defaultRate: 3.75, decimals: 2 },
    { code: "KWD", name: "دينار كويتي", symbol: "د.ك", flag: "🇰🇼", defaultRate: 0.307, decimals: 3 },
    { code: "JOD", name: "دينار أردني", symbol: "د.أ", flag: "🇯🇴", defaultRate: 0.709, decimals: 3 },
    { code: "TRY", name: "ليرة تركية", symbol: "₺", flag: "🇹🇷", defaultRate: 34.5, decimals: 2 },
    { code: "CNY", name: "يوان صيني", symbol: "¥", flag: "🇨🇳", defaultRate: 7.24, decimals: 2 }
  ];

  let currencyRates = {};

  function loadRates() {
    const defaults = {};
    CURRENCIES.forEach((c) => (defaults[c.code] = c.defaultRate));
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.rates)) || {};
      currencyRates = { ...defaults, ...saved, USD: 1 };
    } catch {
      currencyRates = defaults;
    }
  }

  function saveRates() {
    try {
      localStorage.setItem(STORAGE_KEYS.rates, JSON.stringify(currencyRates));
    } catch {}
  }

  function calcCurrency() {
    const amount = numVal("currAmount");
    const fromCode = $("currFrom")?.value || "USD";
    const toCode = $("currTo")?.value || "IQD";

    const fromRate = currencyRates[fromCode] || 1;
    const toRate = currencyRates[toCode] || 1;
    const toMeta = CURRENCIES.find((c) => c.code === toCode) || CURRENCIES[0];

    const inUsd = amount / fromRate;
    const converted = inUsd * toRate;
    const unitRate = toRate / fromRate;

    $("currRateHint").textContent = `1 ${fromCode} = ${fmt(unitRate, unitRate >= 100 ? 0 : 4)} ${toCode}`;
    $("currMainOut").textContent = `${fmt(converted, toMeta.decimals)} ${toMeta.symbol}`;

    const grid = $("currencyAllGrid");
    if (!grid) return;
    grid.innerHTML = CURRENCIES.filter((c) => c.code !== fromCode)
      .map((c) => {
        const val = inUsd * (currencyRates[c.code] || c.defaultRate);
        return `
          <div class="curr-mini-card">
            <span>${c.flag} ${c.name} (${c.code})</span>
            <strong>${fmt(val, c.decimals)} ${c.symbol}</strong>
          </div>
        `;
      })
      .join("");
  }

  function openRatesModal() {
    const wrap = $("ratesInputsWrap");
    if (!wrap) return;
    wrap.innerHTML = CURRENCIES.filter((c) => c.code !== "USD")
      .map(
        (c) => `
        <div class="rate-row">
          <label for="rate_${c.code}">${c.flag} ${c.name} (${c.code})</label>
          <input type="number" step="any" min="0.0001" id="rate_${c.code}" value="${currencyRates[c.code]}" required>
        </div>`
      )
      .join("");
    $("ratesModal")?.showModal();
  }

  function initCurrency() {
    loadRates();

    const optionsHtml = CURRENCIES.map(
      (c) => `<option value="${c.code}">${c.flag} ${c.name} (${c.code})</option>`
    ).join("");

    $("currFrom").innerHTML = optionsHtml;
    $("currTo").innerHTML = optionsHtml;
    $("currFrom").value = "USD";
    $("currTo").value = "IQD";

    ["currAmount", "currFrom", "currTo"].forEach((id) => {
      $(id)?.addEventListener("input", calcCurrency);
      $(id)?.addEventListener("change", calcCurrency);
    });

    $("swapCurrBtn")?.addEventListener("click", () => {
      const a = $("currFrom").value;
      $("currFrom").value = $("currTo").value;
      $("currTo").value = a;
      calcCurrency();
    });

    $("openRatesModalBtn")?.addEventListener("click", openRatesModal);
    $("closeRatesBtn")?.addEventListener("click", () => $("ratesModal")?.close());
    $("ratesModal")?.addEventListener("click", (e) => {
      if (e.target === $("ratesModal")) $("ratesModal").close();
    });

    $("ratesForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      CURRENCIES.filter((c) => c.code !== "USD").forEach((c) => {
        const val = parseFloat($(`rate_${c.code}`)?.value);
        if (Number.isFinite(val) && val > 0) {
          currencyRates[c.code] = val;
        }
      });
      saveRates();
      calcCurrency();
      $("ratesModal")?.close();
      showToast("تم حفظ أسعار الصرف الجديدة ✅");
    });

    $("resetRatesBtn")?.addEventListener("click", () => {
      CURRENCIES.forEach((c) => (currencyRates[c.code] = c.defaultRate));
      saveRates();
      openRatesModal();
      calcCurrency();
      showToast("تمت استعادة الأسعار الافتراضية");
    });

    calcCurrency();
  }

  // =========================================================
  // 7. تقسيم مبلغ / فاتورة بين أشخاص
  // =========================================================

  function calcSplitBill() {
    const total = Math.max(0, numVal("splitTotal"));
    const people = Math.max(1, Math.round(numVal("splitPeople") || 1));
    const tipPct = Math.max(0, numVal("splitTip"));
    const roundUnit = Number($("splitRound")?.value) || 1;

    const tipAmt = total * (tipPct / 100);
    const grand = total + tipAmt;
    const exact = grand / people;
    const rounded = roundUnit > 1 ? Math.ceil(exact / roundUnit) * roundUnit : exact;
    const remainder = Math.max(0, rounded * people - grand);

    $("splitPerPersonOut").textContent = fmtMoney(rounded, "د.ع", roundUnit === 1 ? 2 : 0);
    $("splitExactOut").textContent = fmtMoney(exact, "د.ع", 2);
    $("splitGrandOut").textContent = fmtMoney(grand);
    $("splitTipAmtOut").textContent = fmtMoney(tipAmt);
    $("splitRemainderOut").textContent = fmtMoney(remainder);
  }

  function initSplitBill() {
    ["splitTotal", "splitPeople", "splitTip", "splitRound"].forEach((id) => {
      $(id)?.addEventListener("input", calcSplitBill);
      $(id)?.addEventListener("change", calcSplitBill);
    });

    $("splitMinusBtn")?.addEventListener("click", () => {
      const cur = Math.max(1, Math.round(numVal("splitPeople") || 1) - 1);
      $("splitPeople").value = cur;
      calcSplitBill();
    });

    $("splitPlusBtn")?.addEventListener("click", () => {
      const cur = Math.round(numVal("splitPeople") || 1) + 1;
      $("splitPeople").value = cur;
      calcSplitBill();
    });

    calcSplitBill();
  }

  // =========================================================
  // 8. حاسبة هامش الربح والتسعير
  // =========================================================

  function calcProfit() {
    const buy = numVal("profBuy");
    const extra = numVal("profExtra");
    const sell = numVal("profSell");
    const qty = Math.max(1, numVal("profQty") || 1);

    const unitCost = buy + extra;
    const totalCost = unitCost * qty;
    const totalRev = sell * qty;
    const netProfit = totalRev - totalCost;
    const markup = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;
    const margin = totalRev > 0 ? (netProfit / totalRev) * 100 : 0;

    $("profNetOut").textContent = `${netProfit < 0 ? "−" : ""}${fmt(Math.abs(netProfit), 2)}`;
    $("profMarkupOut").textContent = `${fmt(markup, 1)}%`;
    $("profMarginOut").textContent = `${fmt(margin, 1)}%`;
    $("profTotalCostOut").textContent = fmt(totalCost, 2);
    $("profTotalRevOut").textContent = fmt(totalRev, 2);

    const tCost = numVal("profTargetCost");
    const tRate = numVal("profTargetRate");
    const sellMarkup = tCost * (1 + tRate / 100);
    const gain = sellMarkup - tCost;
    const sellMargin = tRate < 100 ? tCost / (1 - tRate / 100) : NaN;

    $("profTargetSellOut").textContent = fmt(sellMarkup, 2);
    $("profTargetGainOut").textContent = fmt(gain, 2);
    $("profTargetMarginOut").textContent = Number.isFinite(sellMargin) ? fmt(sellMargin, 2) : "—";
  }

  function initProfit() {
    setupSubTabs("prof-tab", "prof-pane", "prof-pane");
    ["profBuy", "profExtra", "profSell", "profQty", "profTargetCost", "profTargetRate"].forEach((id) => {
      $(id)?.addEventListener("input", calcProfit);
    });
    calcProfit();
  }

  // =========================================================
  // 9. حاسبة الأقساط والقروض
  // =========================================================

  function calcLoan() {
    const amount = Math.max(0, numVal("loanAmount"));
    const down = Math.min(amount, Math.max(0, numVal("loanDown")));
    const rate = Math.max(0, numVal("loanRate"));
    const months = Math.max(1, Math.round(numVal("loanMonths") || 1));
    const type = $("loanType")?.value || "reducing";

    const principal = amount - down;
    let monthly = 0;
    let totalInterest = 0;

    if (principal > 0) {
      if (rate === 0) {
        monthly = principal / months;
        totalInterest = 0;
      } else if (type === "flat") {
        totalInterest = principal * (rate / 100) * (months / 12);
        monthly = (principal + totalInterest) / months;
      } else {
        const r = rate / 100 / 12;
        const factor = Math.pow(1 + r, months);
        monthly = (principal * (r * factor)) / (factor - 1);
        totalInterest = monthly * months - principal;
      }
    }

    const totalPaid = down + principal + totalInterest;
    const years = months / 12;

    $("loanMonthlyOut").textContent = fmtMoney(monthly);
    $("loanPrincipalOut").textContent = fmtMoney(principal);
    $("loanInterestOut").textContent = fmtMoney(totalInterest);
    $("loanTotalOut").textContent = fmtMoney(totalPaid);
    $("loanYearsOut").textContent = `${fmt(years, 2)} سنة`;
  }

  function initLoan() {
    ["loanAmount", "loanDown", "loanRate", "loanMonths", "loanType"].forEach((id) => {
      $(id)?.addEventListener("input", calcLoan);
      $(id)?.addEventListener("change", calcLoan);
    });
    calcLoan();
  }

  // =========================================================
  // 18. حاسبة العمر والفرق بين تاريخين + إضافة/طرح أيام
  // =========================================================

  function toISODate(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function calcAgeDate() {
    const sStr = $("ageStartDate")?.value;
    const eStr = $("ageEndDate")?.value;
    if (!sStr || !eStr) return;

    const d1 = new Date(`${sStr}T00:00:00`);
    const d2 = new Date(`${eStr}T00:00:00`);
    if (isNaN(d1) || isNaN(d2)) return;

    const swapped = d1 > d2;
    const start = swapped ? d2 : d1;
    const end = swapped ? d1 : d2;

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const totalDays = Math.round((end - start) / 86400000);
    const totalWeeks = Math.floor(totalDays / 7);
    const totalMonths = years * 12 + months;
    const totalHours = totalDays * 24;

    const dayName = new Intl.DateTimeFormat("ar-IQ", { weekday: "long" }).format(d1);

    let nextAnniv = new Date(end.getFullYear(), d1.getMonth(), d1.getDate());
    if (nextAnniv < end) {
      nextAnniv = new Date(end.getFullYear() + 1, d1.getMonth(), d1.getDate());
    }
    const daysToNext = Math.round((nextAnniv - end) / 86400000);

    $("ageMainOut").textContent = `${years} سنة و ${months} شهر و ${days} يوم`;
    $("ageTotalMonths").textContent = `${fmt(totalMonths, 0)} شهر`;
    $("ageTotalWeeks").textContent = `${fmt(totalWeeks, 0)} أسبوع`;
    $("ageTotalDays").textContent = `${fmt(totalDays, 0)} يوم`;
    $("ageTotalHours").textContent = `${fmt(totalHours, 0)} ساعة`;
    $("ageBirthDay").textContent = dayName;
    $("ageNextBday").textContent = daysToNext === 0 ? "اليوم! 🎉" : `${fmt(daysToNext, 0)} يوم`;
  }

  function calcDateAddSub() {
    const baseStr = $("dateBaseInput")?.value;
    if (!baseStr) return;
    const d = new Date(`${baseStr}T00:00:00`);
    if (isNaN(d)) return;

    const op = $("dateOpSelect")?.value === "sub" ? -1 : 1;
    const val = Math.max(0, Math.round(numVal("dateDeltaVal")));
    const unit = $("dateDeltaUnit")?.value || "days";

    if (unit === "days") d.setDate(d.getDate() + op * val);
    else if (unit === "weeks") d.setDate(d.getDate() + op * val * 7);
    else if (unit === "months") d.setMonth(d.getMonth() + op * val);
    else if (unit === "years") d.setFullYear(d.getFullYear() + op * val);

    const formatted = new Intl.DateTimeFormat("ar-IQ", { dateStyle: "full" }).format(d);
    $("dateCalcOut").textContent = toISODate(d);
    $("dateCalcDayOut").textContent = formatted;
  }

  function initAgeDate() {
    setupSubTabs("age-tab", "age-pane", "age-pane");

    const todayStr = toISODate(new Date());
    if ($("ageEndDate")) $("ageEndDate").value = todayStr;
    if ($("dateBaseInput")) $("dateBaseInput").value = todayStr;

    ["ageStartDate", "ageEndDate"].forEach((id) => {
      $(id)?.addEventListener("input", calcAgeDate);
      $(id)?.addEventListener("change", calcAgeDate);
    });

    ["dateBaseInput", "dateOpSelect", "dateDeltaVal", "dateDeltaUnit"].forEach((id) => {
      $(id)?.addEventListener("input", calcDateAddSub);
      $(id)?.addEventListener("change", calcDateAddSub);
    });

    calcAgeDate();
    calcDateAddSub();
  }

  // =========================================================
  // 19. حاسبة الوقت بين ساعتين
  // =========================================================

  function parseTimeMinutes(str) {
    if (!str || !str.includes(":")) return NaN;
    const [h, m] = str.split(":").map(Number);
    return h * 60 + m;
  }

  function calcTimeDiff() {
    const startMins = parseTimeMinutes($("tdStart")?.value);
    let endMins = parseTimeMinutes($("tdEnd")?.value);
    const breakMins = Math.max(0, numVal("tdBreak"));
    const hourlyRate = Math.max(0, numVal("tdHourlyRate"));

    if (Number.isNaN(startMins) || Number.isNaN(endMins)) return;

    if (endMins < startMins) endMins += 1440;

    const netMins = Math.max(0, endMins - startMins - breakMins);
    const hrs = Math.floor(netMins / 60);
    const mins = Math.round(netMins % 60);
    const decimalHrs = netMins / 60;
    const pay = decimalHrs * hourlyRate;

    $("tdMainOut").textContent = `${hrs} ساعة و ${mins} دقيقة`;
    $("tdDecimalOut").textContent = `${fmt(decimalHrs, 2)} ساعة`;
    $("tdMinutesOut").textContent = `${fmt(netMins, 0)} دقيقة`;
    $("tdSecondsOut").textContent = `${fmt(netMins * 60, 0)} ثانية`;
    $("tdPayOut").textContent = hourlyRate > 0 ? fmtMoney(pay) : "—";
  }

  function initTimeDiff() {
    ["tdStart", "tdEnd", "tdBreak", "tdHourlyRate"].forEach((id) => {
      $(id)?.addEventListener("input", calcTimeDiff);
      $(id)?.addEventListener("change", calcTimeDiff);
    });
    calcTimeDiff();
  }

  // =========================================================
  // 20. حاسبة مساحة الغرفة ومواد البناء
  // =========================================================

  function calcRoomArea() {
    const L = Math.max(0, numVal("roomLen"));
    const W = Math.max(0, numVal("roomWid"));
    const H = Math.max(0, numVal("roomHgt"));
    const tileArea = Math.max(0.01, parseFloat($("tileSize")?.value) || 0.36);
    const wastePct = Math.max(0, numVal("roomWaste"));

    const floorArea = L * W;
    const perimeter = 2 * (L + W);
    const wallsArea = perimeter * H;
    const volume = floorArea * H;

    const tilesNeeded = Math.ceil((floorArea / tileArea) * (1 + wastePct / 100));
    const paintLiters = Math.ceil((wallsArea * 2) / 10);

    const rawTons = (volume * 300) / 12000;
    let acLabel = "1 طن";
    if (rawTons <= 1.05) acLabel = "1 طن";
    else if (rawTons <= 1.65) acLabel = "1.5 طن";
    else if (rawTons <= 2.25) acLabel = "2 طن";
    else if (rawTons <= 2.8) acLabel = "2.5 طن";
    else if (rawTons <= 3.5) acLabel = "3 طن";
    else acLabel = `${fmt(Math.ceil(rawTons * 2) / 2, 1)} طن`;

    $("roomAreaOut").textContent = `${fmt(floorArea, 2)} م²`;
    $("roomPerimOut").textContent = `${fmt(perimeter, 2)} متر`;
    $("roomWallsOut").textContent = `${fmt(wallsArea, 2)} م²`;
    $("roomVolOut").textContent = `${fmt(volume, 2)} م³`;
    $("roomAcOut").textContent = volume > 0 ? acLabel : "—";
    $("roomTilesOut").textContent = `${fmt(tilesNeeded, 0)} قطعة`;
    $("roomPaintOut").textContent = `${fmt(paintLiters, 0)} لتر`;
  }

  function initRoomArea() {
    ["roomLen", "roomWid", "roomHgt", "tileSize", "roomWaste"].forEach((id) => {
      $(id)?.addEventListener("input", calcRoomArea);
      $(id)?.addEventListener("change", calcRoomArea);
    });
    calcRoomArea();
  }

  // =========================================================
  // 21. حاسبة الصحة و BMI والسعرات والماء
  // =========================================================

  function calcBmiHealth() {
    const gender = $("bmiGender")?.value || "male";
    const age = Math.max(5, numVal("bmiAge") || 25);
    const weight = Math.max(1, numVal("bmiWeight") || 70);
    const heightCm = Math.max(50, numVal("bmiHeight") || 170);
    const activity = parseFloat($("bmiActivity")?.value) || 1.375;

    const hMeters = heightCm / 100;
    const bmi = weight / (hMeters * hMeters);

    const minIdeal = 18.5 * hMeters * hMeters;
    const maxIdeal = 24.9 * hMeters * hMeters;

    const bmr =
      gender === "male"
        ? 10 * weight + 6.25 * heightCm - 5 * age + 5
        : 10 * weight + 6.25 * heightCm - 5 * age - 161;

    const tdee = Math.max(1200, Math.round(bmr * activity));
    const cut = Math.max(1200, tdee - 500);
    const water = weight * 0.035;

    const hero = $("bmiHeroBox");
    hero?.classList.remove("bmi-under", "bmi-normal", "bmi-over", "bmi-obese");

    let statusText = "وزن طبيعي ومثالي";
    if (bmi < 18.5) {
      statusText = "نحافة (أقل من الوزن الطبيعي)";
      hero?.classList.add("bmi-under");
    } else if (bmi < 25) {
      statusText = "وزن طبيعي ومثالي ✅";
      hero?.classList.add("bmi-normal");
    } else if (bmi < 30) {
      statusText = "زيادة في الوزن";
      hero?.classList.add("bmi-over");
    } else {
      statusText = "سمنة (يُنصح بإنقاص الوزن)";
      hero?.classList.add("bmi-obese");
    }

    $("bmiValueOut").textContent = fmt(bmi, 2);
    $("bmiStatusOut").textContent = statusText;
    $("bmiIdealRangeOut").textContent = `${fmt(minIdeal, 1)} – ${fmt(maxIdeal, 1)} كغم`;
    $("bmiTdeeOut").textContent = `${fmt(tdee, 0)} سعرة`;
    $("bmiCutOut").textContent = `${fmt(cut, 0)} سعرة`;
    $("bmiWaterOut").textContent = `${fmt(water, 1)} لتر`;
  }

  function initBmiHealth() {
    ["bmiGender", "bmiAge", "bmiWeight", "bmiHeight", "bmiActivity"].forEach((id) => {
      $(id)?.addEventListener("input", calcBmiHealth);
      $(id)?.addEventListener("change", calcBmiHealth);
    });
    calcBmiHealth();
  }

  // =========================================================
  // 22. حاسبة الوقود وتكلفة الرحلة
  // =========================================================

  function calcFuelTrip() {
    const dist = Math.max(0, numVal("fuelDist"));
    const cons = Math.max(0, numVal("fuelCons"));
    const price = Math.max(0, numVal("fuelPrice"));
    const passengers = Math.max(1, Math.round(numVal("fuelPassengers") || 1));

    const liters = (dist / 100) * cons;
    const cost = liters * price;
    const perKm = dist > 0 ? cost / dist : 0;
    const perPass = cost / passengers;

    $("fuelCostOut").textContent = fmtMoney(cost);
    $("fuelLitersOut").textContent = `${fmt(liters, 2)} لتر`;
    $("fuelPerKmOut").textContent = `${fmt(perKm, 1)} د.ع`;
    $("fuelPerPassOut").textContent = fmtMoney(perPass);
    $("fuelRoundTripOut").textContent = fmtMoney(cost * 2);
  }

  function initFuelTrip() {
    ["fuelDist", "fuelCons", "fuelPrice", "fuelPassengers"].forEach((id) => {
      $(id)?.addEventListener("input", calcFuelTrip);
    });

    document.querySelectorAll("[data-fuel-price]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("fuelPrice").value = btn.dataset.fuelPrice;
        calcFuelTrip();
      });
    });

    calcFuelTrip();
  }

  // =========================================================
  // 23. حاسبة الكهرباء والأمبيرات
  // =========================================================

  function calcElectricity() {
    const watts = Math.max(0, numVal("elecWatts"));
    const volts = Math.max(1, numVal("elecVolts") || 220);
    const hours = Math.max(0, numVal("elecHours"));
    const unitPrice = Math.max(0, numVal("elecUnitPrice"));

    const amps = watts / volts;
    const kw = watts / 1000;
    const dayKwh = kw * hours;
    const monthKwh = dayKwh * 30;
    const monthCost = monthKwh * unitPrice;

    $("elecAmpsOut").textContent = `${fmt(amps, 2)} أمبير`;
    $("elecDayKwhOut").textContent = `${fmt(dayKwh, 2)} kWh`;
    $("elecMonthKwhOut").textContent = `${fmt(monthKwh, 1)} kWh`;
    $("elecMonthCostOut").textContent = fmtMoney(monthCost);
    $("elecKwOut").textContent = `${fmt(kw, 2)} kW`;

    const revAmps = Math.max(0, numVal("elecRevAmps"));
    $("elecRevWattsOut").textContent = `${fmt(revAmps * volts, 0)} واط`;
  }

  function initElectricity() {
    ["elecWatts", "elecVolts", "elecHours", "elecUnitPrice", "elecRevAmps"].forEach((id) => {
      $(id)?.addEventListener("input", calcElectricity);
    });

    document.querySelectorAll("[data-elec-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("elecWatts").value = btn.dataset.elecW;
        calcElectricity();
      });
    });

    calcElectricity();
  }

  // =========================================================
  // تشغيل التطبيق وتسجيل Service Worker
  // =========================================================

  function initApp() {
    initTouchZoomGuards();
    initTheme();
    initNavigation();
    initStandardCalc();
    initScientificCalc();
    initWeightPrice();
    initPercentages();
    initDiscount();
    initCurrency();
    initSplitBill();
    initProfit();
    initLoan();
    initAgeDate();
    initTimeDiff();
    initRoomArea();
    initBmiHealth();
    initFuelTrip();
    initElectricity();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((err) => console.warn("Service worker:", err));
    }
  }

  document.addEventListener("DOMContentLoaded", initApp);
})();