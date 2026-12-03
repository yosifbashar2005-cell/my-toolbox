/* =========================================================
   ⚙️ محرك ربط الأدوات الإضافية (50 أداة) — tools-engine.js
   ========================================================= */

(function () {
  const registeredGroups = [];
  const registeredTools = [];
  let toastTimer = null;
  let audioCtx = null;

  // تحويل الأرقام العربية/الفارسية إلى إنجليزية
  function normalizeDigits(raw) {
    if (raw === null || raw === undefined) return "";
    const ar = "٠١٢٣٤٥٦٧٨٩";
    const fa = "۰۱۲۳۴۵۶۷۸۹";
    let s = String(raw).trim();
    for (let i = 0; i < 10; i++) {
      s = s.replaceAll(ar[i], String(i)).replaceAll(fa[i], String(i));
    }
    return s.replace(/,/g, "").replace(/٬/g, "").replace(/٫/g, ".");
  }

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

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(String(text));
      showToast("تم النسخ بنجاح 📋");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = String(text);
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("تم النسخ بنجاح 📋");
    }
  }

  // صوت تنبيه خفيف يعمل بدون إنترنت (للمؤقت وبومودورو وعجلة الحظ)
  function beep(freq = 880, duration = 180, type = "sine") {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration / 1000);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration / 1000);
    } catch {}
  }

  function playAlertPattern() {
    beep(880, 180, "sine");
    setTimeout(() => beep(1100, 180, "sine"), 220);
    setTimeout(() => beep(1320, 320, "sine"), 440);
    if (navigator.vibrate) {
      try {
        navigator.vibrate([180, 100, 180, 100, 260]);
      } catch {}
    }
  }

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(`tbx_${key}`);
        return raw !== null ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(`tbx_${key}`, JSON.stringify(value));
      } catch {}
    }
  };

  // إنشاء حزمة أدوات مساعدة خاصة بكل أداة داخل نطاقها
  function createHelpers(root) {
    const q = (sel) => root.querySelector(sel);
    const qa = (sel) => Array.from(root.querySelectorAll(sel));

    const num = (selOrEl, fallback = 0) => {
      const el = typeof selOrEl === "string" ? q(selOrEl) : selOrEl;
      if (!el) return fallback;
      const v = parseFloat(normalizeDigits(el.value));
      return Number.isFinite(v) ? v : fallback;
    };

    const on = (selOrEl, events, handler) => {
      const els = typeof selOrEl === "string" ? qa(selOrEl) : selOrEl ? [selOrEl] : [];
      const evList = events.split(/\s+/).filter(Boolean);
      els.forEach((el) => {
        evList.forEach((ev) => el.addEventListener(ev, handler));
      });
    };

    const bindSubTabs = () => {
      const tabs = qa("[data-st]");
      const panes = qa("[data-sp]");
      if (!tabs.length || !panes.length) return;
      tabs.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.getAttribute("data-st");
          tabs.forEach((b) => b.classList.toggle("active", b === btn));
          panes.forEach((p) => {
            p.hidden = p.getAttribute("data-sp") !== target;
          });
        });
      });
    };

    return {
      q,
      qa,
      num,
      on,
      fmt,
      fmtMoney,
      escape: escapeHtml,
      normalizeDigits,
      toast: showToast,
      copy: copyText,
      beep,
      playAlertPattern,
      store,
      bindSubTabs
    };
  }

  // تسجيل قسم جديد مع أدواته
  function registerGroup(groupDef) {
    registeredGroups.push(groupDef);
    (groupDef.tools || []).forEach((tool) => {
      registeredTools.push({
        ...tool,
        groupId: groupDef.id,
        category: groupDef.name
      });
    });
  }

  // بناء وربط جميع الأدوات في DOM و TOOL_META قبل تشغيل initNavigation
  function mountAll(toolMetaMap) {
    const drawerNav = document.getElementById("drawerNav");
    const workspace = document.getElementById("workspace");
    if (!drawerNav || !workspace) return;

    registeredGroups.forEach((group) => {
      const tools = group.tools || [];
      if (!tools.length) return;

      // 1. إنشاء مجموعة القائمة الجانبية
      const groupEl = document.createElement("div");
      groupEl.className = "nav-group"; // تبدأ مطوية لترتيب القائمة وتفتح بالضغط أو البحث
      groupEl.dataset.extraGroup = group.id;

      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "nav-group-title";
      titleBtn.setAttribute("data-toggle-group", "");
      titleBtn.innerHTML = `
        <span>${escapeHtml(group.icon)} ${escapeHtml(group.name)} <small class="nav-count">(${tools.length})</small></span>
        <span class="chevron">▾</span>
      `;

      const itemsWrap = document.createElement("div");
      itemsWrap.className = "nav-group-items";

      tools.forEach((tool) => {
        // إضافة بيانات الأداة إلى TOOL_META
        if (toolMetaMap) {
          toolMetaMap[tool.id] = {
            title: tool.title,
            category: group.name
          };
        }

        // زر التنقل في القائمة الجانبية
        const navBtn = document.createElement("button");
        navBtn.type = "button";
        navBtn.className = "nav-item";
        navBtn.dataset.target = tool.id;
        navBtn.dataset.keywords = tool.keywords || tool.title;
        navBtn.textContent = tool.shortTitle || tool.title;
        itemsWrap.appendChild(navBtn);

        // بناء واجهة الأداة داخل workspace
        const section = document.createElement("section");
        section.className = "tool-view";
        section.id = `tool-${tool.id}`;
        section.dataset.tool = tool.id;
        section.hidden = true;

        section.innerHTML = `
          <div class="tool-head">
            <div>
              <h2>${escapeHtml(tool.title)}</h2>
              <p>${escapeHtml(tool.subtitle || "")}</p>
            </div>
            <button type="button" class="inline-guide-btn" data-guide="${escapeHtml(tool.id)}">؟ شرح المعادلة</button>
          </div>
          ${tool.html}
        `;

        workspace.appendChild(section);

        // تشغيل منطق الأداة مع حماية من الأخطاء
        if (typeof tool.init === "function") {
          try {
            const helpers = createHelpers(section);
            helpers.bindSubTabs();
            tool.init(section, helpers);
          } catch (err) {
            console.error(`Error initializing tool "${tool.id}":`, err);
          }
        }
      });

      groupEl.appendChild(titleBtn);
      groupEl.appendChild(itemsWrap);
      drawerNav.appendChild(groupEl);
    });
  }

  window.ToolboxEngine = {
    registerGroup,
    mountAll,
    fmt,
    fmtMoney,
    escape: escapeHtml,
    toast: showToast,
    copy: copyText,
    beep,
    playAlertPattern,
    store
  };
})();