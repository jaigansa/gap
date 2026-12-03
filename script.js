const CONVERSION = { mm: 1, cm: 10, in: 25.4 };
const PRECISION_OPTIONS = {
    in: [
        { value: 4, label: '1/4" precision' },
        { value: 8, label: '1/8" precision' },
        { value: 16, label: '1/16" precision' },
        { value: 32, label: '1/32" precision' }
    ],
    mm: [
        { value: 0, label: '1 mm precision' },
        { value: 1, label: '0.1 mm precision' },
        { value: 2, label: '0.01 mm precision' }
    ],
    cm: [
        { value: 1, label: '0.1 cm precision' },
        { value: 2, label: '0.01 cm precision' },
        { value: 3, label: '0.001 cm precision' }
    ]
};
const DEFAULT_PRECISION = { in: 8, mm: 1, cm: 2 };
const DEFAULTS = {
    lengthInput: "40",
    countInput: "8",
    objectSizeInput: "1/2"
};

let currentUnit = "in";
let precisionByUnit = { ...DEFAULT_PRECISION };

window.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    syncUnitUI();
    calculate();
});

function parseFraction(input) {
    const str = String(input ?? "")
        .trim()
        .replace(/["']/g, "")
        .replace(/\s*(in|mm|cm)\s*$/i, "")
        .replace(/^([+-]?\d+(?:\.\d+)?)-(\d+\/\d+)$/, "$1 $2");

    if (!str) return 0;

    if (!str.includes('/') && !/\s/.test(str)) {
        const val = parseFloat(str);
        return Number.isFinite(val) ? val : 0;
    }

    const parts = str.split(/\s+/);
    let whole = 0;
    let fracStr = parts[0];
    let negative = str.startsWith('-');

    if (parts.length >= 2 && parts[1].includes('/')) {
        whole = parseFloat(parts[0]);
        fracStr = parts[1];
        if (!Number.isFinite(whole)) return 0;
        negative = negative || whole < 0;
        whole = Math.abs(whole);
    } else if (!fracStr.includes('/')) {
        const val = parseFloat(str);
        return Number.isFinite(val) ? val : 0;
    }

    const f = fracStr.split('/');
    if (f.length !== 2) return 0;
    const num = parseFloat(f[0]);
    const den = parseFloat(f[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return 0;

    const magnitude = whole + Math.abs(num / den);
    return (negative || (num < 0) !== (den < 0)) ? -magnitude : magnitude;
}

function toFraction(val, denom = precisionByUnit.in) {
    if (!Number.isFinite(val)) return '0"';

    const sign = val < 0 ? "-" : "";
    const absVal = Math.abs(val);
    let whole = Math.floor(absVal);
    let parts = Math.round((absVal - whole) * denom);

    if (parts === denom) {
        whole += 1;
        parts = 0;
    }
    if (parts === 0) {
        return whole === 0 ? '0"' : `${sign}${whole}"`;
    }

    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const common = gcd(parts, denom);
    const frac = `${parts / common}/${denom / common}`;
    return whole === 0 ? `${sign}${frac}"` : `${sign}${whole} ${frac}"`;
}

function format(valMM, unit) {
    const safe = Number.isFinite(valMM) ? valMM : 0;
    if (unit === 'in') return toFraction(safe / 25.4, precisionByUnit.in);
    if (unit === 'cm') return `${(safe / 10).toFixed(precisionByUnit.cm)} cm`;
    return `${safe.toFixed(precisionByUnit.mm)} mm`;
}

function getMM(id, unit) {
    const el = document.getElementById(id);
    if (!el) return 0;
    const raw = unit === 'in' ? parseFraction(el.value) : parseFloat(el.value);
    return Number.isFinite(raw) ? Math.max(0, raw) * CONVERSION[unit] : 0;
}

function setGapDisplay(el, text, isError) {
    if (!el) return;
    el.innerText = text;
    el.className = isError ? "gap-value is-error" : "gap-value";
}

function syncUnitUI() {
    document.querySelectorAll('.unit-btn').forEach((btn) => {
        const active = btn.dataset.unit === currentUnit;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-unit-label]').forEach((el) => {
        el.innerText = currentUnit;
    });

    const badge = document.getElementById('precisionBadge');
    if (badge) {
        const opts = PRECISION_OPTIONS[currentUnit] || [];
        badge.innerHTML = opts
            .map((o) => `<option value="${o.value}">${o.label}</option>`)
            .join('');
        badge.value = String(precisionByUnit[currentUnit]);
    }

    const mode = currentUnit === 'in' ? 'text' : 'decimal';
    ['lengthInput', 'objectSizeInput'].forEach((id) => {
        document.getElementById(id)?.setAttribute('inputmode', mode);
    });
}

function switchUnit(newUnit) {
    if (!CONVERSION[newUnit] || newUnit === currentUnit) return;

    ['lengthInput', 'objectSizeInput'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const valMM = getMM(id, currentUnit);
        el.value = newUnit === 'in'
            ? toFraction(valMM / 25.4, precisionByUnit.in).replace('"', '')
            : Number((valMM / CONVERSION[newUnit]).toFixed(2)).toString();
    });

    currentUnit = newUnit;
    syncUnitUI();
    calculate();
}

function calculate() {
    const lengthMM = getMM('lengthInput', currentUnit);
    const rawCount = parseFloat(document.getElementById('countInput')?.value);
    const count = Number.isFinite(rawCount) ? Math.max(0, Math.floor(rawCount)) : 0;
    const objectSizeMM = getMM('objectSizeInput', currentUnit);
    const hasObjectWidth = objectSizeMM > 0;

    const betweenGapMM = count > 0
        ? (lengthMM - (count * objectSizeMM)) / (count + 1)
        : lengthMM;
    const middleGapMM = count > 0 ? betweenGapMM + objectSizeMM : lengthMM;

    document.getElementById('gapOutputs')?.classList.toggle('single-output', !hasObjectWidth);
    document.getElementById('betweenGapCard')?.classList.toggle('hidden', !hasObjectWidth);

    setGapDisplay(document.getElementById('middleGapRes'), format(middleGapMM, currentUnit), middleGapMM < 0);

    const middleNoteEl = document.getElementById('middleGapNote');
    if (middleNoteEl) {
        middleNoteEl.innerText = hasObjectWidth ? "Center to center" : "Equal spacing";
    }

    if (hasObjectWidth) {
        const betweenText = betweenGapMM <= 0 ? "no gap" : format(betweenGapMM, currentUnit);
        setGapDisplay(document.getElementById('betweenGapRes'), betweenText, betweenGapMM < 0);
    }

    const warnEl = document.getElementById('gapWarning');
    if (warnEl) {
        let warning = "";
        if (lengthMM <= 0) {
            warning = "Total length must be greater than zero.";
        } else if (hasObjectWidth && count > 0 && betweenGapMM < 0) {
            warning = `Objects exceed total length by ${format((count * objectSizeMM) - lengthMM, currentUnit)}.`;
        } else if (hasObjectWidth && count > 0 && betweenGapMM === 0) {
            warning = "Zero clear gap: objects fill the full length.";
        }
        warnEl.innerText = warning;
        warnEl.classList.toggle('hidden', warning === "");
    }
}

function stepCount(delta) {
    const countEl = document.getElementById('countInput');
    if (!countEl) return;
    const cur = parseFloat(countEl.value);
    countEl.value = String(Math.max(0, (Number.isFinite(cur) ? Math.floor(cur) : 0) + delta));
    calculate();
}

function setupEventListeners() {
    document.querySelectorAll('.unit-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchUnit(btn.dataset.unit));
    });

    ['lengthInput', 'countInput', 'objectSizeInput'].forEach((id) => {
        document.getElementById(id)?.addEventListener('input', calculate);
    });

    document.getElementById('countDecBtn')?.addEventListener('click', () => stepCount(-1));
    document.getElementById('countIncBtn')?.addEventListener('click', () => stepCount(1));

    document.getElementById('precisionBadge')?.addEventListener('change', (e) => {
        const parsed = parseInt(e.target.value, 10);
        if (Number.isFinite(parsed)) {
            precisionByUnit[currentUnit] = parsed;
            calculate();
        }
    });

    document.getElementById('resetBtn')?.addEventListener('click', () => {
        Object.entries(DEFAULTS).forEach(([id, val]) => {
            const el = document.getElementById(id);
            if (el) el.value = val;
        });
        currentUnit = "in";
        precisionByUnit = { ...DEFAULT_PRECISION };
        syncUnitUI();
        calculate();
    });
}
