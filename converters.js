/* =========================================================
   🔄 محرك التحويلات الفورية — صندوق الأدوات (converters.js)
   ========================================================= */

(function () {
  // تحويل الأرقام العربية/الفارسية والفاصلة العربية إلى أرقام قياسية
  function normalizeNumberString(raw) {
    if (raw === null || raw === undefined) return "";
    const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
    const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
    let str = String(raw).trim();

    for (let i = 0; i < 10; i++) {
      str = str.replaceAll(arabicDigits[i], String(i));
      str = str.replaceAll(persianDigits[i], String(i));
    }

    // إزالة فواصل الآلاف وتحويل الفاصلة العشرية العربية
    str = str.replace(/,/g, "").replace(/٬/g, "").replace(/٫/g, ".");
    return str;
  }

  function parseCleanNumber(raw) {
    const cleaned = normalizeNumberString(raw);
    if (cleaned === "" || cleaned === "-" || cleaned === "." || cleaned === "-.") {
      return NaN;
    }
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  // تنسيق ذكي للأرقام (دقيق بدون أصفار زائدة أو أخطاء عشرية)
  function formatConvNumber(value) {
    if (!Number.isFinite(value)) return "";
    if (Object.is(value, -0) || Math.abs(value) < 1e-12) return "0";

    const abs = Math.abs(value);

    // الأرقام الكبيرة جداً أو الصغيرة جداً تُعرض بشكل مقروء
    if (abs >= 1e12 || (abs > 0 && abs < 1e-6)) {
      return Number(value.toPrecision(6)).toString();
    }

    // تقريب لتفادي أخطاء الفاصلة العائمة مثل 0.30000000000000004
    const rounded = Number(value.toPrecision(10));

    // تحديد عدد الخانات العشرية المناسبة حسب حجم الرقم
    let maxFrac = 6;
    if (abs >= 1000) maxFrac = 2;
    else if (abs >= 100) maxFrac = 3;
    else if (abs >= 1) maxFrac = 4;

    return rounded.toLocaleString("en-US", {
      maximumFractionDigits: maxFrac
    });
  }

  // تعريف جميع المحوّلات ووحداتها ومعاملاتها الدقيقة
  const CONVERTERS = {
    weight: {
      containerId: "conv-list-weight",
      defaultUnit: "kg",
      defaultValue: 1,
      units: [
        { id: "kg", label: "كيلوغرام (kg)", factor: 1000 },
        { id: "g", label: "غرام (g)", factor: 1 },
        { id: "mg", label: "ملغرام (mg)", factor: 0.001 },
        { id: "t", label: "طن متري (t)", factor: 1000000 },
        { id: "lb", label: "باوند / رطل (lb)", factor: 453.59237 },
        { id: "oz", label: "أونصة (oz)", factor: 28.349523125 },
        { id: "ozt", label: "أونصة ذهب (ozt)", factor: 31.1034768 },
        { id: "mithqal", label: "مثقال عراقي (5 غ)", factor: 5 }
      ]
    },

    length: {
      containerId: "conv-list-length",
      defaultUnit: "m",
      defaultValue: 1,
      units: [
        { id: "km", label: "كيلومتر (km)", factor: 1000 },
        { id: "m", label: "متر (m)", factor: 1 },
        { id: "cm", label: "سنتيمتر (cm)", factor: 0.01 },
        { id: "mm", label: "مليمتر (mm)", factor: 0.001 },
        { id: "in", label: "إنش / بوصة (in)", factor: 0.0254 },
        { id: "ft", label: "قدم (ft)", factor: 0.3048 },
        { id: "yd", label: "ياردة (yd)", factor: 0.9144 },
        { id: "mi", label: "ميل بري (mi)", factor: 1609.344 }
      ]
    },

    volume: {
      containerId: "conv-list-volume",
      defaultUnit: "l",
      defaultValue: 1,
      units: [
        { id: "m3", label: "متر مكعب (m³ / CBM)", factor: 1000 },
        { id: "l", label: "لتر (L)", factor: 1 },
        { id: "ml", label: "مللتر (mL / cm³)", factor: 0.001 },
        { id: "usgal", label: "غالون أمريكي (US gal)", factor: 3.785411784 },
        { id: "ukgal", label: "غالون بريطاني (UK gal)", factor: 4.54609 },
        { id: "cup", label: "كوب قياسي (240 mL)", factor: 0.24 },
        { id: "tbsp", label: "ملعقة طعام (15 mL)", factor: 0.015 },
        { id: "tsp", label: "ملعقة شاي (5 mL)", factor: 0.005 }
      ]
    },

    time: {
      containerId: "conv-list-time",
      defaultUnit: "min",
      defaultValue: 30,
      units: [
        { id: "s", label: "ثانية (s)", factor: 1 },
        { id: "min", label: "دقيقة (min)", factor: 60 },
        { id: "h", label: "ساعة (h)", factor: 3600 },
        { id: "d", label: "يوم (d)", factor: 86400 },
        { id: "wk", label: "أسبوع (wk)", factor: 604800 },
        { id: "mo", label: "شهر (≈ 30.44 يوم)", factor: 2629800 },
        { id: "yr", label: "سنة (365.25 يوم)", factor: 31557600 }
      ]
    },

    temp: {
      containerId: "conv-list-temp",
      defaultUnit: "c",
      defaultValue: 25,
      allowNegative: true,
      units: [
        {
          id: "c",
          label: "سيليزية (°C)",
          toBase: (v) => v,
          fromBase: (v) => v
        },
        {
          id: "f",
          label: "فهرنهايت (°F)",
          toBase: (v) => ((v - 32) * 5) / 9,
          fromBase: (v) => (v * 9) / 5 + 32
        },
        {
          id: "k",
          label: "كلفن (K)",
          toBase: (v) => v - 273.15,
          fromBase: (v) => v + 273.15
        }
      ]
    },

    area: {
      containerId: "conv-list-area",
      defaultUnit: "m2",
      defaultValue: 2500,
      units: [
        { id: "m2", label: "متر مربع (m²)", factor: 1 },
        { id: "dunam_iq", label: "دونم عراقي (2,500 م²)", factor: 2500 },
        { id: "olk", label: "أولك عراقي (100 م²)", factor: 100 },
        { id: "dunam_lev", label: "دونم شامي (1,000 م²)", factor: 1000 },
        { id: "ha", label: "هكتار (ha)", factor: 10000 },
        { id: "km2", label: "كيلومتر مربع (km²)", factor: 1000000 },
        { id: "feddan", label: "فدان زراعي", factor: 4200.833 },
        { id: "acre", label: "أيكر (Acre)", factor: 4046.8564224 },
        { id: "ft2", label: "قدم مربع (ft²)", factor: 0.09290304 },
        { id: "cm2", label: "سنتيمتر مربع (cm²)", factor: 0.0001 }
      ]
    },

    speed: {
      containerId: "conv-list-speed",
      defaultUnit: "kmh",
      defaultValue: 100,
      units: [
        { id: "kmh", label: "كم / ساعة (km/h)", factor: 1 / 3.6 },
        { id: "ms", label: "متر / ثانية (m/s)", factor: 1 },
        { id: "mph", label: "ميل / ساعة (mph)", factor: 0.44704 },
        { id: "kn", label: "عقدة بحرية (Knot)", factor: 1852 / 3600 },
        { id: "mach", label: "ماخ (سرعة الصوت)", factor: 343 }
      ]
    },

    data: {
      containerId: "conv-list-data",
      defaultUnit: "gb",
      defaultValue: 1,
      units: [
        { id: "bit", label: "بت (Bit)", factor: 0.125 },
        { id: "b", label: "بايت (Byte)", factor: 1 },
        { id: "kb", label: "كيلوبايت (KB)", factor: 1024 },
        { id: "mb", label: "ميجابايت (MB)", factor: 1048576 },
        { id: "gb", label: "جيجابايت (GB)", factor: 1073741824 },
        { id: "tb", label: "تيرابايت (TB)", factor: 1099511627776 },
        { id: "pb", label: "بيتابايت (PB)", factor: 1125899906842624 }
      ]
    }
  };

  function buildConverter(key, config) {
    const container = document.getElementById(config.containerId);
    if (!container) return;

    const topBar = document.createElement("div");
    topBar.className = "conv-clear-bar";
    topBar.innerHTML = `
      <span>اكتب في أي خانة للتحويل الفوري</span>
      <div style="display:flex;gap:6px;">
        ${
          config.allowNegative
            ? `<button type="button" class="conv-reset-btn" data-sign-toggle title="تبديل الإشارة سالب/موجب">± سالب/موجب</button>`
            : ""
        }
        <button type="button" class="conv-reset-btn" data-clear-conv>مسح الكل</button>
      </div>
    `;
    container.innerHTML = "";
    container.appendChild(topBar);

    const rowMap = new Map();
    let activeUnitId = config.defaultUnit;

    function setActiveRow(unitId) {
      activeUnitId = unitId;
      rowMap.forEach(({ row }, id) => {
        row.classList.toggle("active-row", id === unitId);
      });
    }

    function updateFromUnit(sourceUnitId, rawText, formatSource = false) {
      const sourceUnit = config.units.find((u) => u.id === sourceUnitId);
      if (!sourceUnit) return;

      const parsed = parseCleanNumber(rawText);

      if (Number.isNaN(parsed)) {
        // إذا كانت الخانة فارغة نمسح بقية الخانات
        rowMap.forEach(({ input }, id) => {
          if (id !== sourceUnitId) input.value = "";
        });
        return;
      }

      const baseVal = sourceUnit.toBase
        ? sourceUnit.toBase(parsed)
        : parsed * sourceUnit.factor;

      rowMap.forEach(({ input, unit }, id) => {
        if (id === sourceUnitId && !formatSource) return;
        const converted = unit.fromBase
          ? unit.fromBase(baseVal)
          : baseVal / unit.factor;
        input.value = formatConvNumber(converted);
      });
    }

    config.units.forEach((unit) => {
      const row = document.createElement("div");
      row.className = "conv-row";

      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.className = "conv-input";
      input.placeholder = "0";
      input.setAttribute("aria-label", unit.label);
      input.autocomplete = "off";

      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "conv-unit-pill";
      pill.textContent = unit.label;
      pill.title = "اضغط للكتابة في هذه الوحدة";

      input.addEventListener("focus", () => {
        setActiveRow(unit.id);
        // إزالة فواصل الآلاف أثناء الكتابة لتسهيل التعديل
        const clean = normalizeNumberString(input.value);
        if (clean !== input.value) {
          input.value = clean;
        }
        input.select();
      });

      input.addEventListener("input", () => {
        setActiveRow(unit.id);
        updateFromUnit(unit.id, input.value, false);
      });

      input.addEventListener("blur", () => {
        const parsed = parseCleanNumber(input.value);
        if (!Number.isNaN(parsed)) {
          input.value = formatConvNumber(parsed);
        }
      });

      pill.addEventListener("click", () => {
        setActiveRow(unit.id);
        input.focus();
      });

      row.appendChild(input);
      row.appendChild(pill);
      container.appendChild(row);
      rowMap.set(unit.id, { row, input, unit });
    });

    // زر مسح الكل
    topBar.querySelector("[data-clear-conv]")?.addEventListener("click", () => {
      rowMap.forEach(({ input }) => {
        input.value = "";
      });
      const activeObj = rowMap.get(activeUnitId);
      activeObj?.input.focus();
    });

    // زر تبديل الإشارة ± (لمحوّل الحرارة)
    topBar.querySelector("[data-sign-toggle]")?.addEventListener("click", () => {
      const activeObj = rowMap.get(activeUnitId);
      if (!activeObj) return;
      const val = parseCleanNumber(activeObj.input.value);
      if (Number.isNaN(val)) {
        activeObj.input.value = "-";
        activeObj.input.focus();
        return;
      }
      const flipped = -val;
      activeObj.input.value = String(flipped);
      updateFromUnit(activeUnitId, activeObj.input.value, true);
    });

    // تهيئة القيمة الافتراضية
    setActiveRow(config.defaultUnit);
    updateFromUnit(config.defaultUnit, String(config.defaultValue), true);
  }

  function initAllConverters() {
    Object.entries(CONVERTERS).forEach(([key, cfg]) => buildConverter(key, cfg));
  }

  document.addEventListener("DOMContentLoaded", initAllConverters);

  window.ToolboxConverters = {
    init: initAllConverters,
    parseCleanNumber,
    formatConvNumber
  };
})();