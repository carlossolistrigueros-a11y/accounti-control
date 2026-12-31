import './styles/main.css';
import { COUNTRIES, CURRENCIES } from './data/countries.js';
import { COLOR_THEMES, applyAccentColor } from './lib/theme.js';
import {
  ACCOUNT_CATEGORIES,
  buildQuickTemplateEntry,
  buildSampleEntries,
  computeLedgerAndStatements,
  createBusiness,
  exportStatementsCSV,
  syncBusinessTaxAccountNames,
  validateJournalEntry
} from './lib/accounting.js';
import {
  computeAge,
  defaultState,
  esc,
  fmtMoney,
  loadState,
  r2,
  resetStorage,
  saveState,
  todayISO,
  uid
} from './lib/storage.js';
import {
  hapticFeedback,
  initNativeShell,
  isNativeAndroid,
  updateNativeStatusBarColor
} from './lib/native.js';

let state = loadState();

let ui = {
  screen: state.onboarded && state.businesses.length > 0 ? 'app' : 'onboarding',
  tab: 'resumen', // 'resumen' | 'diario' | 'libros' | 'estados' | 'negocios'
  diaryMode: 'quick', // 'quick' | 'manual'
  booksSubtab: 'trial', // 'trial' | 'mayor' | 'plan'
  stmtSubtab: 'balance', // 'balance' | 'resultados' | 'patrimonio'
  errorMsg: '',
  successMsg: '',
  globalNotice: '',
  confirmDeleteEntryId: null,
  editingBizId: null, // null | 'new' | biz.id
  manualLines: [
    { accountCode: '1102', side: 'debe', amount: '' },
    { accountCode: '4101', side: 'haber', amount: '' }
  ],
  quickDraft: {
    type: 'sale_cash',
    date: todayISO(),
    description: '',
    amount: '',
    applyVat: true,
    paymentMethod: 'bank',
    costOfGoods: ''
  },
  onboardingDraft: {
    name: state.profile.name || '',
    birthDate: state.profile.birthDate || '',
    countryCode: state.profile.countryCode || 'CR',
    accentColor: state.profile.accentColor || '#1d4ed8',
    bizName: '',
    bizSector: 'Comercio / Servicios',
    currency: '$',
    vatName: 'IVA',
    vatRate: 13,
    incomeTaxName: 'Impuesto sobre la Renta',
    incomeTaxRate: 30,
    loadSample: true
  }
};

function getActiveBusiness() {
  return state.businesses.find((b) => b.id === state.activeBusinessId) || state.businesses[0] || null;
}

function getActiveAccentColor() {
  return ui.screen === 'onboarding'
    ? ui.onboardingDraft.accentColor || '#1d4ed8'
    : state.profile.accentColor || '#1d4ed8';
}

function applyThemeAndColor() {
  const t = state.settings.theme || 'system';
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
  const hex = applyAccentColor(getActiveAccentColor());
  updateNativeStatusBarColor(hex);
}

const ICONS = {
  logo: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="8" y1="15" x2="8" y2="17"/><line x1="12" y1="13" x2="12" y2="17"/><line x1="16" y1="14" x2="16" y2="17"/></svg>`,
  resumen: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
  diario: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  libros: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  estados: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>`,
  negocios: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9h1"/><path d="M9 13h1"/><path d="M9 17h1"/></svg>`,
  plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  undo: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`,
  download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  print: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`
};

function renderColorPicker(currentHex, prefix) {
  return `
    <div class="color-grid">
      ${COLOR_THEMES.map((ct) => {
        const active = ct.hex.toLowerCase() === (currentHex || '').toLowerCase();
        return `<button type="button" data-cprefix="${prefix}" data-chex="${ct.hex}" title="${esc(ct.name)}" class="color-swatch ${active ? 'active' : ''}" style="background:${ct.hex}; color:#fff;">${active ? '✓' : ''}</button>`;
      }).join('')}
      <label class="color-custom-wrap">
        <input id="${prefix}-custom-color" type="color" value="${esc(currentHex || '#1d4ed8')}" />
        <span>Otro</span>
      </label>
    </div>
  `;
}

// ==================== ONBOARDING ====================

function renderOnboarding() {
  const d = ui.onboardingDraft;
  const countryOpts = COUNTRIES.map((co) => `<option value="${co.code}" ${co.code === d.countryCode ? 'selected' : ''}>${esc(co.name)}</option>`).join('');
  const currencyOpts = CURRENCIES.map((cu) => `<option value="${esc(cu.symbol)}" ${cu.symbol === d.currency ? 'selected' : ''}>${esc(cu.label)}</option>`).join('');

  return `
    <div class="app-shell">
      <div class="main-scroll" style="padding-bottom:28px; padding-top:calc(18px + var(--safe-top));">
        <div class="card" style="display:flex; flex-direction:column; gap:16px;">
          <div class="brand-row">
            <div class="brand-icon" style="width:44px; height:44px; border-radius:13px;">${ICONS.logo}</div>
            <div>
              <h1>ACCOUNTI Control</h1>
              <p class="text-xs muted">Contabilidad multiempresa PYMES · NIIF para PYMES</p>
            </div>
          </div>

          <form id="onboarding-form" style="display:flex; flex-direction:column; gap:14px;">
            <div class="section-label">1. Tus datos personales</div>

            <div class="field">
              <label for="ob-name">Nombre completo *</label>
              <input id="ob-name" class="input" type="text" required placeholder="Ej. Carlos Solís" value="${esc(d.name)}" />
            </div>

            <div class="grid-2">
              <div class="field">
                <label for="ob-birth">Fecha de nacimiento *</label>
                <input id="ob-birth" class="input" type="date" required value="${esc(d.birthDate)}" max="2020-12-31" min="1925-01-01" />
              </div>
              <div class="field">
                <label for="ob-country">País de origen *</label>
                <select id="ob-country" class="select">${countryOpts}</select>
              </div>
            </div>

            <div class="field">
              <label>Color de la app</label>
              ${renderColorPicker(d.accentColor, 'ob')}
            </div>

            <div style="border-top:1px solid var(--border); padding-top:14px; display:flex; flex-direction:column; gap:12px;">
              <div class="section-label">2. Tu primer negocio (luego podrás agregar más)</div>

              <div class="field">
                <label for="ob-biz-name">Nombre del negocio *</label>
                <input id="ob-biz-name" class="input" type="text" required placeholder="Ej. Cafetería Sofía S.A." value="${esc(d.bizName)}" />
              </div>

              <div class="grid-2">
                <div class="field">
                  <label for="ob-biz-sector">Actividad / Giro</label>
                  <input id="ob-biz-sector" class="input" type="text" value="${esc(d.bizSector)}" placeholder="Comercio, Servicios..." />
                </div>
                <div class="field">
                  <label for="ob-currency">Moneda genérica</label>
                  <select id="ob-currency" class="select">${currencyOpts}</select>
                </div>
              </div>

              <div class="grid-3-1">
                <div class="field">
                  <label for="ob-vat-name">Impuesto Valor Agregado</label>
                  <input id="ob-vat-name" class="input" type="text" required value="${esc(d.vatName)}" placeholder="IVA, IGV, ITBMS..." />
                </div>
                <div class="field">
                  <label for="ob-vat-rate">Tasa (%)</label>
                  <input id="ob-vat-rate" class="input tabular" type="number" step="0.5" min="0" max="50" required value="${esc(d.vatRate)}" />
                </div>
              </div>

              <div class="grid-3-1">
                <div class="field">
                  <label for="ob-inc-name">Impuesto de Renta</label>
                  <input id="ob-inc-name" class="input" type="text" required value="${esc(d.incomeTaxName)}" placeholder="ISR, Renta..." />
                </div>
                <div class="field">
                  <label for="ob-inc-rate">Tasa (%)</label>
                  <input id="ob-inc-rate" class="input tabular" type="number" step="0.5" min="0" max="60" required value="${esc(d.incomeTaxRate)}" />
                </div>
              </div>

              <label style="display:flex; align-items:center; gap:10px; padding:6px 0; font-size:13px; cursor:pointer;">
                <input id="ob-sample" type="checkbox" ${d.loadSample ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--primary);" />
                <span>Cargar 6 asientos de ejemplo para ver los Estados Financieros al instante</span>
              </label>
            </div>

            <button type="submit" class="btn btn-primary btn-full">Crear negocio y abrir ACCOUNTI Control</button>
          </form>
        </div>
      </div>
    </div>
  `;
}

// ==================== TOP BAR & BOTTOM NAV ====================

function renderTopBar(biz) {
  const undoStack = Array.isArray(biz.deletedEntries) ? biz.deletedEntries : [];
  const hasUndo = undoStack.length > 0;
  return `
    <header class="top-bar">
      <div class="brand-row">
        <div class="brand-icon">${ICONS.logo}</div>
        <div style="min-width:0;">
          <div style="font-weight:800; font-size:14.5px; line-height:1.1;">ACCOUNTI Control</div>
          <div class="text-xs muted" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(biz.vatName)} ${biz.vatRate}% · Renta ${biz.incomeTaxRate}%</div>
        </div>
      </div>

      <div class="top-actions">
        <button
          id="btn-global-undo"
          type="button"
          class="undo-btn ${hasUndo ? 'has-undo' : ''}"
          ${hasUndo ? '' : 'disabled'}
          title="${hasUndo ? 'Deshacer última eliminación de asiento' : 'Sin asientos eliminados por revertir'}"
          aria-label="Deshacer eliminación de asiento"
        >
          ${ICONS.undo}
          <span>Undo</span>
          ${hasUndo ? `<span class="undo-count tabular">${undoStack.length}</span>` : ''}
        </button>

        <select id="active-biz-switcher" class="biz-switcher" style="max-width:128px;" aria-label="Cambiar negocio activo">
          ${state.businesses.map((b) => `<option value="${b.id}" ${b.id === biz.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
        </select>
      </div>
    </header>
  `;
}

function renderBottomNav() {
  const tabs = [
    { id: 'resumen', label: 'Resumen', icon: ICONS.resumen },
    { id: 'diario', label: 'Diario', icon: ICONS.diario },
    { id: 'libros', label: 'Libros', icon: ICONS.libros },
    { id: 'estados', label: 'Estados', icon: ICONS.estados },
    { id: 'negocios', label: 'Negocios', icon: ICONS.negocios }
  ];
  return `
    <nav class="bottom-nav" aria-label="Navegación principal">
      ${tabs.map((t) => `
        <button data-tab="${t.id}" class="nav-item ${ui.tab === t.id ? 'active' : ''}">
          ${t.icon}
          <span>${t.label}</span>
        </button>
      `).join('')}
    </nav>
  `;
}

// ==================== TAB 1: RESUMEN ====================

function renderResumenTab(biz, report) {
  const c = biz.currency;
  const k = report.kpis;
  const ts = report.taxSummary;

  return `
    <section class="card" style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:flex; flex-direction:column; gap:4px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div class="section-label">Contabilidad Activa</div>
          <span class="badge ${report.balanceSheet.balanceCheckOk ? 'ok' : 'err'}">
            ${report.balanceSheet.balanceCheckOk ? 'Conciliado NIIF PYMES ✓' : 'Revisar cuadre'}
          </span>
        </div>
        <h1>${esc(biz.name)}</h1>
        <div class="text-xs muted">${esc(biz.sector)} · ${esc(biz.periodLabel)} · ${biz.entries.length} asientos</div>
      </div>

      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button id="btn-quick-go-diary" class="btn btn-primary btn-sm" style="flex:1;">${ICONS.plus} Nuevo asiento</button>
        <button id="btn-quick-go-stmt" class="btn btn-secondary btn-sm" style="flex:1;">${ICONS.estados} Ver Estados NIIF</button>
      </div>
    </section>

    <div class="kpi-grid">
      <div class="kpi-card">
        <span class="text-xs muted">Efectivo y Bancos</span>
        <span class="kpi-val tabular" style="color:var(--primary);">${fmtMoney(k.totalCash, c)}</span>
      </div>
      <div class="kpi-card">
        <span class="text-xs muted">Utilidad / Pérdida Neta</span>
        <span class="kpi-val tabular" style="color:${k.netProfit >= 0 ? 'var(--success)' : 'var(--error)'};">${fmtMoney(k.netProfit, c)}</span>
      </div>
      <div class="kpi-card">
        <span class="text-xs muted">Total Activos</span>
        <span class="kpi-val tabular">${fmtMoney(k.totalAssets, c)}</span>
      </div>
      <div class="kpi-card">
        <span class="text-xs muted">Pasivos / Patrimonio</span>
        <span class="kpi-val tabular" style="font-size:14px;">${fmtMoney(k.totalLiabilities, c)} / ${fmtMoney(k.totalEquity, c)}</span>
      </div>
    </div>

    <section class="card-flush">
      <div class="stmt-section" style="border-top:none;">Resumen Fiscal del Periodo</div>
      <div class="stmt-row">
        <span>${esc(biz.vatName)} Débito Fiscal (Ventas)</span>
        <strong class="tabular">${fmtMoney(ts.vatDebit, c)}</strong>
      </div>
      <div class="stmt-row">
        <span>(−) ${esc(biz.vatName)} Crédito Fiscal (Compras)</span>
        <strong class="tabular">${fmtMoney(ts.vatCredit, c)}</strong>
      </div>
      <div class="stmt-row subtotal">
        <span>${ts.vatNetPayable >= 0 ? `${esc(biz.vatName)} Neto a Pagar` : `${esc(biz.vatName)} Saldo a Favor`}</span>
        <span class="tabular" style="color:${ts.vatNetPayable >= 0 ? 'var(--warning)' : 'var(--success)'};">${fmtMoney(Math.abs(ts.vatNetPayable), c)}</span>
      </div>
      <div class="stmt-row">
        <span>Provisión ${esc(biz.incomeTaxName)} (${biz.incomeTaxRate}%)</span>
        <strong class="tabular">${fmtMoney(ts.incomeTaxProvision, c)}</strong>
      </div>
    </section>

    ${biz.entries.length === 0 ? `
      <section class="card" style="text-align:center; display:flex; flex-direction:column; gap:10px;">
        <p class="text-sm muted">Este negocio aún no tiene asientos registrados. Puedes registrar tu primer asiento en <strong>Diario</strong> o cargar un mes de ejemplo.</p>
        <button id="btn-load-sample" class="btn btn-secondary btn-full">Cargar 6 asientos de ejemplo</button>
      </section>
    ` : ''}
  `;
}

// ==================== TAB 2: LIBRO DIARIO ====================

function renderDiarioTab(biz) {
  const c = biz.currency;
  const q = ui.quickDraft;
  const acctOpts = biz.accounts.map((a) => `<option value="${esc(a.code)}">${esc(a.code)} · ${esc(a.name)}</option>`).join('');

  const manualDebe = r2(ui.manualLines.filter((l) => l.side === 'debe').reduce((s, l) => s + (Number(l.amount) || 0), 0));
  const manualHaber = r2(ui.manualLines.filter((l) => l.side === 'haber').reduce((s, l) => s + (Number(l.amount) || 0), 0));
  const manualBalanced = manualDebe > 0 && Math.abs(manualDebe - manualHaber) <= 0.01;

  const baseAmt = r2(Math.max(0, Number(q.amount) || 0));
  const showVatToggle = ['sale_cash', 'sale_credit', 'buy_inventory', 'expense', 'buy_asset'].includes(q.type);
  const showPayMethod = ['capital', 'sale_cash', 'buy_inventory', 'expense', 'buy_asset', 'collect_ar', 'pay_ap'].includes(q.type);
  const allowCreditPay = ['buy_inventory', 'expense', 'buy_asset'].includes(q.type);
  const calcVat = showVatToggle && q.applyVat && biz.vatRate > 0 ? r2((baseAmt * biz.vatRate) / 100) : 0;

  return `
    ${ui.errorMsg ? `<div class="alert err">${esc(ui.errorMsg)}</div>` : ''}
    ${ui.successMsg ? `<div class="alert ok">${esc(ui.successMsg)}</div>` : ''}

    <div class="subtabs">
      <button data-dmode="quick" class="dmode-btn chip ${ui.diaryMode === 'quick' ? 'active' : ''}">Registro Rápido PYME</button>
      <button data-dmode="manual" class="dmode-btn chip ${ui.diaryMode === 'manual' ? 'active' : ''}">Asiento Manual (Partida Doble)</button>
    </div>

    ${ui.diaryMode === 'quick' ? `
      <form id="quick-entry-form" class="card" style="display:flex; flex-direction:column; gap:11px;">
        <div class="section-label">Asistente de Asientos · ${esc(biz.name)}</div>

        <div class="grid-2">
          <div class="field">
            <label for="q-type">Tipo de operación</label>
            <select id="q-type" class="select">
              <option value="sale_cash" ${q.type === 'sale_cash' ? 'selected' : ''}>Venta de contado</option>
              <option value="sale_credit" ${q.type === 'sale_credit' ? 'selected' : ''}>Venta al crédito</option>
              <option value="buy_inventory" ${q.type === 'buy_inventory' ? 'selected' : ''}>Compra de inventario</option>
              <option value="expense" ${q.type === 'expense' ? 'selected' : ''}>Gasto operativo</option>
              <option value="buy_asset" ${q.type === 'buy_asset' ? 'selected' : ''}>Compra de equipo/mobiliario</option>
              <option value="capital" ${q.type === 'capital' ? 'selected' : ''}>Aporte de capital</option>
              <option value="collect_ar" ${q.type === 'collect_ar' ? 'selected' : ''}>Cobro a cliente (CxC)</option>
              <option value="pay_ap" ${q.type === 'pay_ap' ? 'selected' : ''}>Pago a proveedor (CxP)</option>
            </select>
          </div>
          <div class="field">
            <label for="q-date">Fecha</label>
            <input id="q-date" class="input" type="date" required value="${esc(q.date)}" />
          </div>
        </div>

        <div class="field">
          <label for="q-desc">Descripción</label>
          <input id="q-desc" class="input" type="text" placeholder="Ej. Factura #045 venta de mercadería" value="${esc(q.description)}" />
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="q-amt">Monto base (${esc(c.trim())}) *</label>
            <input id="q-amt" class="input tabular" type="number" inputmode="decimal" step="0.01" min="0.01" required placeholder="0.00" value="${esc(q.amount)}" />
          </div>
          ${showPayMethod ? `
            <div class="field">
              <label for="q-pay">Medio de pago</label>
              <select id="q-pay" class="select">
                <option value="bank" ${q.paymentMethod === 'bank' ? 'selected' : ''}>Bancos</option>
                <option value="cash" ${q.paymentMethod === 'cash' ? 'selected' : ''}>Efectivo (Caja)</option>
                ${allowCreditPay ? `<option value="credit" ${q.paymentMethod === 'credit' ? 'selected' : ''}>Al crédito (Deuda)</option>` : ''}
              </select>
            </div>
          ` : `<div></div>`}
        </div>

        ${q.type === 'sale_cash' ? `
          <div class="field">
            <label for="q-cogs">Costo de la mercadería vendida (opcional)</label>
            <input id="q-cogs" class="input tabular" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" value="${esc(q.costOfGoods)}" />
          </div>
        ` : ''}

        ${showVatToggle ? `
          <label style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border-radius:10px; background:var(--surface-alt); font-size:13px; cursor:pointer;">
            <span>Aplicar ${esc(biz.vatName)} (${biz.vatRate}%) ${baseAmt > 0 && q.applyVat ? `→ +${fmtMoney(calcVat, c)} (Total: ${fmtMoney(baseAmt + calcVat, c)})` : ''}</span>
            <input id="q-vat" type="checkbox" ${q.applyVat ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--primary);" />
          </label>
        ` : ''}

        <button type="submit" class="btn btn-primary btn-full">${ICONS.plus} Registrar asiento en Libro Diario</button>
      </form>
    ` : `
      <form id="manual-entry-form" class="card" style="display:flex; flex-direction:column; gap:11px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="section-label">Asiento Manual (Partida Doble)</span>
          <span id="m-balance-badge" class="badge ${manualBalanced ? 'ok' : 'neutral'}">${manualBalanced ? 'Cuadrado ✓' : 'Debe ≠ Haber'}</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="m-date">Fecha</label>
            <input id="m-date" class="input" type="date" required value="${todayISO()}" />
          </div>
          <div class="field">
            <label for="m-desc">Detalle *</label>
            <input id="m-desc" class="input" type="text" required placeholder="Concepto del asiento" />
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:8px;">
          ${ui.manualLines.map((ln, idx) => `
            <div style="padding:10px; border-radius:12px; border:1px solid var(--border); background:var(--surface-alt); display:flex; flex-direction:column; gap:8px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span class="text-xs muted" style="font-weight:700;">Línea #${idx + 1}</span>
                ${ui.manualLines.length > 2 ? `<button type="button" data-rm-line="${idx}" class="rm-mline" style="background:none; border:none; color:var(--error); font-size:12px; font-weight:700; cursor:pointer;">Quitar</button>` : ''}
              </div>
              <select data-macc="${idx}" class="macc select">
                ${biz.accounts.map((a) => `<option value="${esc(a.code)}" ${ln.accountCode === a.code ? 'selected' : ''}>${esc(a.code)} · ${esc(a.name)}</option>`).join('')}
              </select>
              <div class="grid-2">
                <select data-mside="${idx}" class="mside select">
                  <option value="debe" ${ln.side === 'debe' ? 'selected' : ''}>DEBE (Cargo)</option>
                  <option value="haber" ${ln.side === 'haber' ? 'selected' : ''}>HABER (Abono)</option>
                </select>
                <input data-mamt="${idx}" class="mamt input tabular" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" value="${esc(ln.amount)}" />
              </div>
            </div>
          `).join('')}
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-size:12.5px;" class="tabular">
          <span>Debe: <strong id="m-total-debe">${fmtMoney(manualDebe, c)}</strong> · Haber: <strong id="m-total-haber">${fmtMoney(manualHaber, c)}</strong></span>
          <button type="button" id="btn-add-mline" style="background:none; border:none; color:var(--primary); font-weight:800; cursor:pointer;">+ Línea</button>
        </div>

        <button type="submit" id="btn-save-manual" ${manualBalanced ? '' : 'disabled'} class="btn btn-primary btn-full">Guardar Asiento Contable</button>
      </form>
    `}

    <!-- Journal History -->
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <h2>Libro Diario (${biz.entries.length})</h2>
      <span class="text-xs muted">Más recientes primero</span>
    </div>

    ${biz.entries.length === 0
      ? `<div class="card text-sm muted" style="text-align:center;">Aún no hay asientos en <strong>${esc(biz.name)}</strong>.</div>`
      : [...biz.entries].reverse().map((ent, revIdx) => {
          const num = biz.entries.length - revIdx;
          const accName = (code) => {
            const found = biz.accounts.find((a) => a.code === code);
            return found ? `${found.code} ${found.name}` : code;
          };
          return `
            <article class="entry-card">
              <div class="entry-head">
                <div>
                  <div class="text-xs muted tabular">Asiento #${num} · ${esc(ent.date)}</div>
                  <strong class="text-sm">${esc(ent.description)}</strong>
                </div>
                <button data-del-entry="${ent.id}" title="Eliminar asiento" class="del-entry-btn" style="background:none; border:none; color:var(--error); cursor:pointer; padding:4px;">${ICONS.trash}</button>
              </div>
              ${ent.lines.map((l) => `
                <div class="entry-line tabular">
                  <span style="${l.haber > 0 ? 'padding-left:14px;' : 'font-weight:700;'}">${esc(accName(l.accountCode))}</span>
                  <span style="font-weight:700; color:${l.debe > 0 ? 'var(--primary)' : 'var(--text-muted)'};">
                    ${l.debe > 0 ? `D ${fmtMoney(l.debe, c)}` : `H ${fmtMoney(l.haber, c)}`}
                  </span>
                </div>
              `).join('')}
            </article>
          `;
        }).join('')}
  `;
}

// ==================== TAB 3: LIBROS (MAYOR, COMPROBACIÓN, PLAN) ====================

function renderLibrosTab(biz, report) {
  const c = biz.currency;
  const tb = report.trialBalance;

  return `
    <div class="subtabs">
      <button data-bsub="trial" class="bsub-btn chip ${ui.booksSubtab === 'trial' ? 'active' : ''}">Balance Comprobación</button>
      <button data-bsub="mayor" class="bsub-btn chip ${ui.booksSubtab === 'mayor' ? 'active' : ''}">Libro Mayor (Cuentas T)</button>
      <button data-bsub="plan" class="bsub-btn chip ${ui.booksSubtab === 'plan' ? 'active' : ''}">Plan de Cuentas</button>
    </div>

    ${ui.booksSubtab === 'trial' ? `
      <section class="card-flush">
        <div class="stmt-head" style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:11px; opacity:0.85; font-weight:700;">BALANCE DE COMPROBACIÓN</div>
            <div style="font-size:15px; font-weight:800;">${esc(biz.name)}</div>
          </div>
          <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${tb.isBalanced ? 'Cuadrado ✓' : 'Descuadrado'}</span>
        </div>

        <div class="stmt-row subtotal">
          <span>Cuenta</span>
          <span>Deudor / Acreedor</span>
        </div>

        ${tb.rows.length === 0
          ? `<div style="padding:18px; text-align:center;" class="text-sm muted">Sin movimientos registrados.</div>`
          : tb.rows.map((a) => `
              <div class="stmt-row tabular">
                <span style="min-width:0;"><strong>${esc(a.code)}</strong> ${esc(a.name)}</span>
                <span style="flex-shrink:0; font-weight:700; color:${a.debitBalance > 0 ? 'var(--primary)' : 'var(--text)'};">
                  ${a.debitBalance > 0 ? `D ${fmtMoney(a.debitBalance, c)}` : `H ${fmtMoney(a.creditBalance, c)}`}
                </span>
              </div>
            `).join('')}

        <div class="stmt-row grand tabular">
          <span>Totales (Debe / Haber)</span>
          <span>${fmtMoney(tb.totalDebe, c)} / ${fmtMoney(tb.totalHaber, c)}</span>
        </div>
      </section>
    ` : ''}

    ${ui.booksSubtab === 'mayor' ? `
      ${report.ledger.length === 0
        ? `<div class="card text-sm muted" style="text-align:center;">Registra asientos en el Libro Diario para mayorizar automáticamente las Cuentas T.</div>`
        : report.ledger.map((acc) => `
            <article class="t-card">
              <div class="t-header">
                <span>${esc(acc.code)} · ${esc(acc.name)}</span>
                <span class="badge neutral tabular">${acc.debitBalance > 0 ? `Deudor ${fmtMoney(acc.debitBalance, c)}` : `Acreedor ${fmtMoney(acc.creditBalance, c)}`}</span>
              </div>
              <div class="t-grid tabular">
                <div class="t-col">
                  <strong style="color:var(--primary);">DEBE</strong>
                  ${acc.movements.filter((m) => m.debe > 0).map((m) => `<div style="display:flex; justify-content:space-between; gap:4px;"><span class="muted">${esc(m.date.slice(5))}</span><span>${fmtMoney(m.debe, c)}</span></div>`).join('') || '<span class="muted">—</span>'}
                  <div style="border-top:1px solid var(--border); padding-top:4px; font-weight:800;">Σ ${fmtMoney(acc.totalDebe, c)}</div>
                </div>
                <div class="t-col">
                  <strong style="color:var(--primary);">HABER</strong>
                  ${acc.movements.filter((m) => m.haber > 0).map((m) => `<div style="display:flex; justify-content:space-between; gap:4px;"><span class="muted">${esc(m.date.slice(5))}</span><span>${fmtMoney(m.haber, c)}</span></div>`).join('') || '<span class="muted">—</span>'}
                  <div style="border-top:1px solid var(--border); padding-top:4px; font-weight:800;">Σ ${fmtMoney(acc.totalHaber, c)}</div>
                </div>
              </div>
            </article>
          `).join('')}
    ` : ''}

    ${ui.booksSubtab === 'plan' ? `
      <form id="add-account-form" class="card" style="display:flex; flex-direction:column; gap:10px;">
        <div class="section-label">Agregar cuenta personalizada a ${esc(biz.name)}</div>
        <div class="grid-3-1">
          <input id="na-name" class="input" type="text" required placeholder="Nombre de la cuenta (ej. Caja Chica)" />
          <input id="na-code" class="input tabular" type="text" required placeholder="Código (1107)" />
        </div>
        <select id="na-cat" class="select">
          ${ACCOUNT_CATEGORIES.map((cat) => `<option value="${cat.id}">${esc(cat.label)} (${esc(cat.section)})</option>`).join('')}
        </select>
        <button type="submit" class="btn btn-primary btn-sm">${ICONS.plus} Agregar al Plan de Cuentas</button>
      </form>

      <section class="card-flush">
        ${ACCOUNT_CATEGORIES.map((cat) => {
          const list = biz.accounts.filter((a) => a.category === cat.id);
          return `
            <div class="stmt-section">${esc(cat.label)} · ${esc(cat.section)}</div>
            ${list.map((a) => `
              <div class="stmt-row">
                <span><strong>${esc(a.code)}</strong> ${esc(a.name)}</span>
                <span class="text-xs muted">${a.nature === 'debit' ? 'Deudora' : 'Acreedora'}</span>
              </div>
            `).join('')}
          `;
        }).join('')}
      </section>
    ` : ''}
  `;
}

// ==================== TAB 4: ESTADOS FINANCIEROS NIIF PYMES ====================

function renderEstadosTab(biz, report) {
  const c = biz.currency;
  const bs = report.balanceSheet;
  const is = report.incomeStatement;
  const cf = report.cashFlow;
  const ts = report.taxSummary;

  return `
    <div class="subtabs no-print">
      <button data-ssub="balance" class="ssub-btn chip ${ui.stmtSubtab === 'balance' ? 'active' : ''}">Situación Financiera</button>
      <button data-ssub="resultados" class="ssub-btn chip ${ui.stmtSubtab === 'resultados' ? 'active' : ''}">Resultado Integral</button>
      <button data-ssub="flujo" class="ssub-btn chip ${ui.stmtSubtab === 'flujo' ? 'active' : ''}">Flujos de Efectivo</button>
      <button data-ssub="patrimonio" class="ssub-btn chip ${ui.stmtSubtab === 'patrimonio' ? 'active' : ''}">Patrimonio y Fiscal</button>
    </div>

    <div class="grid-2 no-print">
      <button id="btn-print-stmt" class="btn btn-secondary btn-sm">${ICONS.print} Imprimir / PDF</button>
      <button id="btn-export-csv" class="btn btn-secondary btn-sm">${ICONS.download} Exportar CSV</button>
    </div>

    ${ui.stmtSubtab === 'balance' ? `
      <section class="card-flush">
        <div class="stmt-head">
          <div style="font-size:11px; opacity:0.88; font-weight:700;">NIIF PARA PYMES · SECCIÓN 4</div>
          <div style="font-size:16px; font-weight:800;">Estado de Situación Financiera</div>
          <div style="font-size:12px; opacity:0.9;">${esc(biz.name)} · ${esc(biz.periodLabel)} · Moneda: ${esc(c.trim())}</div>
        </div>

        <div class="stmt-section">Activos Corrientes (Sección 4.5)</div>
        ${bs.currentAssets.length === 0
          ? `<div class="stmt-row muted"><span>Sin saldos</span><span>${fmtMoney(0, c)}</span></div>`
          : bs.currentAssets.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Total Activos Corrientes</span><span>${fmtMoney(bs.totalCurrentAssets, c)}</span></div>

        <div class="stmt-section">Activos No Corrientes (Sección 4.6 y 17)</div>
        ${bs.nonCurrentAssets.length === 0
          ? `<div class="stmt-row muted"><span>Sin saldos</span><span>${fmtMoney(0, c)}</span></div>`
          : bs.nonCurrentAssets.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Total Activos No Corrientes</span><span>${fmtMoney(bs.totalNonCurrentAssets, c)}</span></div>

        <div class="stmt-row grand tabular"><span>TOTAL ACTIVOS</span><span>${fmtMoney(bs.totalAssets, c)}</span></div>

        <div class="stmt-section">Pasivos Corrientes (Sección 4.7)</div>
        ${bs.currentLiabilities.length === 0
          ? `<div class="stmt-row muted"><span>Sin saldos</span><span>${fmtMoney(0, c)}</span></div>`
          : bs.currentLiabilities.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Total Pasivos Corrientes</span><span>${fmtMoney(bs.totalCurrentLiabilities, c)}</span></div>

        <div class="stmt-section">Pasivos No Corrientes (Sección 4.8)</div>
        ${bs.nonCurrentLiabilities.length === 0
          ? `<div class="stmt-row muted"><span>Sin saldos</span><span>${fmtMoney(0, c)}</span></div>`
          : bs.nonCurrentLiabilities.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Total Pasivos No Corrientes</span><span>${fmtMoney(bs.totalNonCurrentLiabilities, c)}</span></div>

        <div class="stmt-row subtotal tabular"><span>TOTAL PASIVOS</span><span>${fmtMoney(bs.totalLiabilities, c)}</span></div>

        <div class="stmt-section">Patrimonio (Sección 6)</div>
        ${bs.equityRows.length === 0
          ? `<div class="stmt-row muted"><span>Sin saldos</span><span>${fmtMoney(0, c)}</span></div>`
          : bs.equityRows.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>TOTAL PATRIMONIO</span><span>${fmtMoney(bs.totalEquity, c)}</span></div>

        <div class="stmt-row grand tabular">
          <span>TOTAL PASIVOS + PATRIMONIO</span>
          <span>${fmtMoney(bs.totalLiabilitiesAndEquity, c)}</span>
        </div>

        <div style="padding:10px 14px; font-size:12px; font-weight:700; color:${bs.balanceCheckOk ? 'var(--success)' : 'var(--error)'}; background:${bs.balanceCheckOk ? 'var(--success-soft)' : 'var(--error-soft)'};">
          ${bs.balanceCheckOk ? '✓ Ecuación Contable verificada: Total Activos = Total Pasivos + Patrimonio' : `Diferencia detectada: ${fmtMoney(bs.balanceDiff, c)}`}
        </div>
      </section>
    ` : ''}

    ${ui.stmtSubtab === 'resultados' ? `
      <section class="card-flush">
        <div class="stmt-head">
          <div style="font-size:11px; opacity:0.88; font-weight:700;">NIIF PARA PYMES · SECCIÓN 5 Y 29</div>
          <div style="font-size:16px; font-weight:800;">Estado del Resultado Integral</div>
          <div style="font-size:12px; opacity:0.9;">${esc(biz.name)} · ${esc(biz.periodLabel)}</div>
        </div>

        <div class="stmt-section">Ingresos de Actividades Ordinarias (Sección 23)</div>
        ${is.revenues.length === 0
          ? `<div class="stmt-row muted"><span>Sin ingresos registrados</span><span>${fmtMoney(0, c)}</span></div>`
          : is.revenues.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(a.signedBalance, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Total Ingresos</span><span>${fmtMoney(is.totalRevenue, c)}</span></div>

        <div class="stmt-section">Costo de Ventas</div>
        ${is.costs.length === 0
          ? `<div class="stmt-row muted"><span>Sin costo de ventas</span><span>${fmtMoney(0, c)}</span></div>`
          : is.costs.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(-a.signedBalance, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>UTILIDAD BRUTA</span><span>${fmtMoney(is.grossProfit, c)}</span></div>

        <div class="stmt-section">Gastos Operativos</div>
        ${is.expenses.length === 0
          ? `<div class="stmt-row muted"><span>Sin gastos registrados</span><span>${fmtMoney(0, c)}</span></div>`
          : is.expenses.map((a) => `<div class="stmt-row tabular"><span>${esc(a.code)} ${esc(a.name)}</span><span>${fmtMoney(-a.signedBalance, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>UTILIDAD ANTES DE IMPUESTOS</span><span>${fmtMoney(is.preTaxProfit, c)}</span></div>

        <div class="stmt-row tabular">
          <span>(−) ${esc(biz.incomeTaxName)} (${biz.incomeTaxRate}% s/ utilidad)</span>
          <span style="color:var(--error);">${fmtMoney(-is.incomeTaxProvision, c)}</span>
        </div>

        <div class="stmt-row grand tabular" style="color:${is.netProfit >= 0 ? 'var(--success)' : 'var(--error)'};">
          <span>${is.netProfit >= 0 ? 'UTILIDAD NETA DEL PERIODO' : 'PÉRDIDA NETA DEL PERIODO'}</span>
          <span>${fmtMoney(is.netProfit, c)}</span>
        </div>
      </section>
    ` : ''}

    ${ui.stmtSubtab === 'flujo' ? `
      <section class="card-flush">
        <div class="stmt-head">
          <div style="font-size:11px; opacity:0.88; font-weight:700;">NIIF PARA PYMES · SECCIÓN 7 (MÉTODO DIRECTO)</div>
          <div style="font-size:16px; font-weight:800;">Estado de Flujos de Efectivo</div>
          <div style="font-size:12px; opacity:0.9;">${esc(biz.name)} · ${esc(biz.periodLabel)}</div>
        </div>

        <div class="stmt-section">Actividades de Operación (Sección 7.4)</div>
        ${cf.operatingItems.length === 0
          ? `<div class="stmt-row muted"><span>Sin flujos de efectivo operativos</span><span>${fmtMoney(0, c)}</span></div>`
          : cf.operatingItems.map((it) => `<div class="stmt-row tabular"><span>${esc(it.label)}</span><span style="color:${it.amount >= 0 ? 'var(--success)' : 'var(--error)'};">${fmtMoney(it.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Flujo Neto de Operación</span><span>${fmtMoney(cf.operatingTotal, c)}</span></div>

        <div class="stmt-section">Actividades de Inversión (Sección 7.5)</div>
        ${cf.investingItems.length === 0
          ? `<div class="stmt-row muted"><span>Sin flujos de inversión</span><span>${fmtMoney(0, c)}</span></div>`
          : cf.investingItems.map((it) => `<div class="stmt-row tabular"><span>${esc(it.label)}</span><span style="color:${it.amount >= 0 ? 'var(--success)' : 'var(--error)'};">${fmtMoney(it.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Flujo Neto de Inversión</span><span>${fmtMoney(cf.investingTotal, c)}</span></div>

        <div class="stmt-section">Actividades de Financiación (Sección 7.6)</div>
        ${cf.financingItems.length === 0
          ? `<div class="stmt-row muted"><span>Sin flujos de financiación</span><span>${fmtMoney(0, c)}</span></div>`
          : cf.financingItems.map((it) => `<div class="stmt-row tabular"><span>${esc(it.label)}</span><span style="color:${it.amount >= 0 ? 'var(--success)' : 'var(--error)'};">${fmtMoney(it.amount, c)}</span></div>`).join('')}
        <div class="stmt-row subtotal tabular"><span>Flujo Neto de Financiación</span><span>${fmtMoney(cf.financingTotal, c)}</span></div>

        <div class="stmt-row subtotal tabular">
          <span>Variación Neta del Efectivo</span>
          <span>${fmtMoney(cf.netCashChange, c)}</span>
        </div>
        <div class="stmt-row tabular">
          <span>Efectivo y Equivalentes al Inicio del Periodo</span>
          <span>${fmtMoney(cf.openingCash, c)}</span>
        </div>
        <div class="stmt-row grand tabular">
          <span>EFECTIVO Y EQUIVALENTES AL FINAL DEL PERIODO</span>
          <span>${fmtMoney(cf.closingCash, c)}</span>
        </div>

        <div style="padding:10px 14px; font-size:12px; font-weight:700; color:${cf.reconciled ? 'var(--success)' : 'var(--error)'}; background:${cf.reconciled ? 'var(--success-soft)' : 'var(--error-soft)'};">
          ${cf.reconciled ? '✓ Conciliado con Efectivo y Bancos (1101 + 1102) del Estado de Situación Financiera' : 'Revisar conciliación de efectivo'}
        </div>
      </section>
    ` : ''}

    ${ui.stmtSubtab === 'patrimonio' ? `
      <section class="card-flush">
        <div class="stmt-head">
          <div style="font-size:11px; opacity:0.88; font-weight:700;">NIIF PARA PYMES · SECCIÓN 6</div>
          <div style="font-size:16px; font-weight:800;">Estado de Cambios en el Patrimonio</div>
          <div style="font-size:12px; opacity:0.9;">${esc(biz.name)} · ${esc(biz.periodLabel)}</div>
        </div>
        <div class="stmt-row tabular"><span>Capital y Resultados Acumulados</span><span>${fmtMoney(bs.baseEquity, c)}</span></div>
        <div class="stmt-row tabular"><span>(+/−) Resultado Integral Neto del Periodo</span><span style="color:${is.netProfit >= 0 ? 'var(--success)' : 'var(--error)'};">${fmtMoney(is.netProfit, c)}</span></div>
        <div class="stmt-row grand tabular"><span>PATRIMONIO FINAL DEL PERIODO</span><span>${fmtMoney(bs.totalEquity, c)}</span></div>
      </section>

      <section class="card-flush">
        <div class="stmt-section" style="border-top:none;">Declaración Fiscal Estimada (${esc(biz.name)})</div>
        <div class="stmt-row tabular"><span>${esc(biz.vatName)} (${biz.vatRate}%) cobrado en ventas</span><strong>${fmtMoney(ts.vatDebit, c)}</strong></div>
        <div class="stmt-row tabular"><span>${esc(biz.vatName)} pagado en compras (Crédito Fiscal)</span><strong>${fmtMoney(ts.vatCredit, c)}</strong></div>
        <div class="stmt-row subtotal tabular"><span>${ts.vatNetPayable >= 0 ? `Neto a pagar de ${esc(biz.vatName)}` : `Crédito a favor de ${esc(biz.vatName)}`}</span><span>${fmtMoney(Math.abs(ts.vatNetPayable), c)}</span></div>
        <div class="stmt-row subtotal tabular"><span>Provisión de ${esc(biz.incomeTaxName)} (${biz.incomeTaxRate}%)</span><span>${fmtMoney(ts.incomeTaxProvision, c)}</span></div>
      </section>
    ` : ''}
  `;
}

// ==================== TAB 5: NEGOCIOS (MULTIEMPRESA) Y PERFIL ====================

function renderBusinessFormModal() {
  if (!ui.editingBizId) return '';
  const isNew = ui.editingBizId === 'new';
  const existing = !isNew ? state.businesses.find((b) => b.id === ui.editingBizId) : null;
  const countryPreset = COUNTRIES.find((c) => c.code === state.profile.countryCode) || COUNTRIES[0];

  const vals = existing || {
    name: '',
    sector: 'Comercio / Servicios',
    currency: '$',
    vatName: countryPreset.vatName,
    vatRate: countryPreset.vatRate,
    incomeTaxName: countryPreset.incomeTaxName,
    incomeTaxRate: countryPreset.incomeTaxRate,
    periodLabel: `Periodo Fiscal ${new Date().getFullYear()}`
  };

  const currencyOpts = CURRENCIES.map((cu) => `<option value="${esc(cu.symbol)}" ${cu.symbol === vals.currency ? 'selected' : ''}>${esc(cu.label)}</option>`).join('');

  return `
    <form id="biz-editor-form" class="card" style="border:2px solid var(--primary); display:flex; flex-direction:column; gap:11px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="section-label">${isNew ? 'Nuevo Negocio (Contabilidad Independiente)' : 'Editar Configuración del Negocio'}</span>
        <button type="button" id="btn-cancel-biz-edit" style="background:none; border:none; color:var(--text-muted); font-weight:700; cursor:pointer;">Cancelar</button>
      </div>

      <div class="field">
        <label for="bf-name">Nombre del negocio *</label>
        <input id="bf-name" class="input" type="text" required value="${esc(vals.name)}" placeholder="Ej. Ferretería Central" />
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="bf-sector">Actividad</label>
          <input id="bf-sector" class="input" type="text" value="${esc(vals.sector)}" />
        </div>
        <div class="field">
          <label for="bf-period">Periodo contable</label>
          <input id="bf-period" class="input" type="text" value="${esc(vals.periodLabel)}" />
        </div>
      </div>

      <div class="field">
        <label for="bf-currency">Moneda genérica</label>
        <select id="bf-currency" class="select">${currencyOpts}</select>
      </div>

      <div class="grid-3-1">
        <div class="field">
          <label for="bf-vat-name">Impuesto Valor Agregado</label>
          <input id="bf-vat-name" class="input" type="text" required value="${esc(vals.vatName)}" />
        </div>
        <div class="field">
          <label for="bf-vat-rate">Tasa (%)</label>
          <input id="bf-vat-rate" class="input tabular" type="number" step="0.5" min="0" max="50" required value="${esc(vals.vatRate)}" />
        </div>
      </div>

      <div class="grid-3-1">
        <div class="field">
          <label for="bf-inc-name">Impuesto de Renta</label>
          <input id="bf-inc-name" class="input" type="text" required value="${esc(vals.incomeTaxName)}" />
        </div>
        <div class="field">
          <label for="bf-inc-rate">Tasa (%)</label>
          <input id="bf-inc-rate" class="input tabular" type="number" step="0.5" min="0" max="60" required value="${esc(vals.incomeTaxRate)}" />
        </div>
      </div>

      <button type="submit" class="btn btn-primary btn-full">${isNew ? 'Crear negocio separado' : 'Guardar configuración'}</button>
    </form>
  `;
}

function renderNegociosTab(activeBiz) {
  const p = state.profile;
  const age = computeAge(p.birthDate);
  const countryOpts = COUNTRIES.map((co) => `<option value="${co.code}" ${co.code === p.countryCode ? 'selected' : ''}>${esc(co.name)}</option>`).join('');

  return `
    ${ui.successMsg ? `<div class="alert ok">${esc(ui.successMsg)}</div>` : ''}

    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <div>
        <div class="section-label">Contabilidades Separadas</div>
        <h1>Mis Negocios (${state.businesses.length})</h1>
      </div>
      <button id="btn-new-biz" class="btn btn-primary btn-sm">${ICONS.plus} Nuevo negocio</button>
    </div>

    ${renderBusinessFormModal()}

    ${state.businesses.map((b) => {
      const isAct = b.id === activeBiz.id;
      return `
        <article class="biz-card ${isAct ? 'active' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div>
              <h2>${esc(b.name)}</h2>
              <div class="text-xs muted">${esc(b.sector)} · ${esc(b.periodLabel)}</div>
              <div class="text-xs muted" style="margin-top:3px;">
                Moneda <strong>${esc(b.currency.trim())}</strong> · ${esc(b.vatName)} ${b.vatRate}% · ${esc(b.incomeTaxName)} ${b.incomeTaxRate}% · <strong>${b.entries.length} asientos</strong>
              </div>
            </div>
            ${isAct ? `<span class="badge ok">Activo</span>` : ''}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${!isAct ? `<button data-select-biz="${b.id}" class="select-biz-btn btn btn-primary btn-sm" style="flex:1;">Abrir contabilidad</button>` : ''}
            <button data-edit-biz="${b.id}" class="edit-biz-btn btn btn-secondary btn-sm">Configurar impuestos</button>
            ${state.businesses.length > 1 ? `<button data-del-biz="${b.id}" class="del-biz-btn btn btn-danger btn-sm">${ICONS.trash}</button>` : ''}
          </div>
        </article>
      `;
    }).join('')}

    <!-- User Profile & App Appearance -->
    <form id="user-profile-form" class="card" style="display:flex; flex-direction:column; gap:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <div class="section-label">Usuario y Apariencia</div>
          <h2>Perfil de ${esc(p.name)}</h2>
        </div>
        <span class="badge neutral">${isNativeAndroid() ? 'Android App' : 'Web / PWA'}</span>
      </div>

      <div class="field">
        <label for="up-name">Nombre</label>
        <input id="up-name" class="input" type="text" required value="${esc(p.name)}" />
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="up-birth">Nacimiento ${age !== null ? `(${age} años)` : ''}</label>
          <input id="up-birth" class="input" type="date" required value="${esc(p.birthDate)}" />
        </div>
        <div class="field">
          <label for="up-country">País de origen</label>
          <select id="up-country" class="select">${countryOpts}</select>
        </div>
      </div>

      <div class="field">
        <label>Color de la app</label>
        ${renderColorPicker(p.accentColor, 'up')}
      </div>

      <div class="field">
        <label for="up-theme">Modo de pantalla</label>
        <select id="up-theme" class="select">
          <option value="system" ${state.settings.theme === 'system' ? 'selected' : ''}>Automático (teléfono)</option>
          <option value="light" ${state.settings.theme === 'light' ? 'selected' : ''}>Claro</option>
          <option value="dark" ${state.settings.theme === 'dark' ? 'selected' : ''}>Oscuro</option>
        </select>
      </div>

      <button type="submit" class="btn btn-primary btn-full">Guardar perfil</button>

      <div style="border-top:1px solid var(--border); padding-top:10px; display:flex; justify-content:space-between; align-items:center;">
        <span class="text-xs muted">ACCOUNTI Control · v1.0</span>
        <button id="btn-reset-all" type="button" style="background:none; border:none; color:var(--error); font-weight:700; font-size:12.5px; cursor:pointer;">Borrar todos los datos</button>
      </div>
    </form>
  `;
}

// ==================== MAIN RENDER & EVENTS ====================

function renderDeleteConfirmModal(biz) {
  if (!ui.confirmDeleteEntryId) return '';
  const idx = biz.entries.findIndex((e) => e.id === ui.confirmDeleteEntryId);
  if (idx === -1) return '';
  const entry = biz.entries[idx];
  const totalDebe = r2((entry.lines || []).reduce((s, l) => s + (Number(l.debe) || 0), 0));

  return `
    <div id="delete-modal-backdrop" class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="del-modal-title">
      <div class="modal-card">
        <div class="section-label" style="color:var(--error);">Confirmar eliminación</div>
        <h2 id="del-modal-title">¿Eliminar el Asiento #${idx + 1}?</h2>
        <div style="padding:10px 12px; border-radius:11px; background:var(--surface-alt); border:1px solid var(--border); display:flex; flex-direction:column; gap:3px;">
          <strong class="text-sm">${esc(entry.description)}</strong>
          <span class="text-xs muted tabular">Fecha: ${esc(entry.date)} · Total: ${fmtMoney(totalDebe, biz.currency)}</span>
        </div>
        <p class="text-xs muted">
          Al confirmar, se actualizarán automáticamente el Libro Mayor y los Estados Financieros. Podrás revertir esta eliminación desde cualquier pantalla usando el botón <strong>Undo</strong> arriba.
        </p>
        <div class="grid-2" style="margin-top:4px;">
          <button id="btn-cancel-delete-entry" type="button" class="btn btn-secondary">Cancelar</button>
          <button id="btn-confirm-delete-entry" type="button" class="btn btn-danger" style="font-weight:800;">Sí, eliminar</button>
        </div>
      </div>
    </div>
  `;
}

function renderApp() {
  const biz = getActiveBusiness();
  if (!biz) {
    ui.screen = 'onboarding';
    return renderOnboarding();
  }
  const report = computeLedgerAndStatements(biz);
  const body =
    ui.tab === 'resumen'
      ? renderResumenTab(biz, report)
      : ui.tab === 'diario'
        ? renderDiarioTab(biz)
        : ui.tab === 'libros'
          ? renderLibrosTab(biz, report)
          : ui.tab === 'estados'
            ? renderEstadosTab(biz, report)
            : renderNegociosTab(biz);

  return `
    <div class="app-shell">
      ${renderTopBar(biz)}
      <main class="main-scroll">
        ${ui.globalNotice ? `<div class="alert ok no-print" style="display:flex; justify-content:space-between; align-items:center; gap:8px;"><span>${esc(ui.globalNotice)}</span><button id="btn-dismiss-notice" type="button" style="background:none; border:none; color:inherit; font-weight:900; cursor:pointer;">✕</button></div>` : ''}
        ${body}
      </main>
      ${renderBottomNav()}
      ${renderDeleteConfirmModal(biz)}
    </div>
  `;
}

function captureOnboardingDraft() {
  const n = document.getElementById('ob-name');
  if (!n) return;
  ui.onboardingDraft = {
    ...ui.onboardingDraft,
    name: n.value,
    birthDate: document.getElementById('ob-birth')?.value || '',
    countryCode: document.getElementById('ob-country')?.value || 'CR',
    bizName: document.getElementById('ob-biz-name')?.value || '',
    bizSector: document.getElementById('ob-biz-sector')?.value || 'Comercio / Servicios',
    currency: document.getElementById('ob-currency')?.value || '$',
    vatName: document.getElementById('ob-vat-name')?.value || 'IVA',
    vatRate: Number(document.getElementById('ob-vat-rate')?.value ?? 13),
    incomeTaxName: document.getElementById('ob-inc-name')?.value || 'Impuesto sobre la Renta',
    incomeTaxRate: Number(document.getElementById('ob-inc-rate')?.value ?? 30),
    loadSample: Boolean(document.getElementById('ob-sample')?.checked)
  };
}

function render() {
  applyThemeAndColor();
  const root = document.getElementById('app');
  root.innerHTML = ui.screen === 'onboarding' ? renderOnboarding() : renderApp();
  bindEvents();
}

function bindEvents() {
  // Color swatches (onboarding & profile)
  document.querySelectorAll('.color-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hex = btn.dataset.chex;
      hapticFeedback('tap', state.settings.haptics);
      if (btn.dataset.cprefix === 'ob') {
        captureOnboardingDraft();
        ui.onboardingDraft.accentColor = hex;
      } else {
        state.profile.accentColor = hex;
        saveState(state);
      }
      render();
    });
  });

  document.getElementById('ob-custom-color')?.addEventListener('input', (e) => {
    captureOnboardingDraft();
    ui.onboardingDraft.accentColor = e.target.value;
    applyThemeAndColor();
  });
  document.getElementById('ob-custom-color')?.addEventListener('change', () => render());

  document.getElementById('up-custom-color')?.addEventListener('input', (e) => {
    state.profile.accentColor = e.target.value;
    applyThemeAndColor();
  });
  document.getElementById('up-custom-color')?.addEventListener('change', () => {
    saveState(state);
    render();
  });

  // Onboarding
  const obForm = document.getElementById('onboarding-form');
  if (obForm) {
    document.getElementById('ob-country')?.addEventListener('change', (e) => {
      const co = COUNTRIES.find((x) => x.code === e.target.value);
      if (!co) return;
      document.getElementById('ob-vat-name').value = co.vatName;
      document.getElementById('ob-vat-rate').value = co.vatRate;
      document.getElementById('ob-inc-name').value = co.incomeTaxName;
      document.getElementById('ob-inc-rate').value = co.incomeTaxRate;
    });

    obForm.addEventListener('submit', (e) => {
      e.preventDefault();
      captureOnboardingDraft();
      const d = ui.onboardingDraft;
      const co = COUNTRIES.find((x) => x.code === d.countryCode) || COUNTRIES[0];
      state.profile = {
        name: d.name.trim(),
        birthDate: d.birthDate,
        countryCode: co.code,
        countryName: co.name,
        accentColor: d.accentColor || '#1d4ed8'
      };
      const firstBiz = createBusiness({
        name: d.bizName,
        sector: d.bizSector,
        currency: d.currency,
        vatName: d.vatName,
        vatRate: d.vatRate,
        incomeTaxName: d.incomeTaxName,
        incomeTaxRate: d.incomeTaxRate
      });
      if (d.loadSample) firstBiz.entries = buildSampleEntries(firstBiz);
      state.businesses = [firstBiz];
      state.activeBusinessId = firstBiz.id;
      state.onboarded = true;
      saveState(state);
      ui.screen = 'app';
      ui.tab = 'resumen';
      hapticFeedback('success', state.settings.haptics);
      render();
    });
    return;
  }

  // Active Business Switcher
  document.getElementById('active-biz-switcher')?.addEventListener('change', (e) => {
    state.activeBusinessId = e.target.value;
    saveState(state);
    ui.errorMsg = '';
    ui.successMsg = '';
    ui.globalNotice = '';
    ui.confirmDeleteEntryId = null;
    hapticFeedback('tap', state.settings.haptics);
    render();
  });

  // Global Undo (available on every screen, per active business)
  document.getElementById('btn-global-undo')?.addEventListener('click', () => {
    const biz = getActiveBusiness();
    if (!biz || !Array.isArray(biz.deletedEntries) || biz.deletedEntries.length === 0) return;
    const restored = biz.deletedEntries.pop();
    if (!restored || !restored.entry) return;
    const insertAt = Math.max(0, Math.min(Number(restored.index) || 0, biz.entries.length));
    biz.entries.splice(insertAt, 0, restored.entry);
    ui.confirmDeleteEntryId = null;
    ui.globalNotice = `Asiento restaurado: "${restored.entry.description || 'Asiento contable'}".`;
    saveState(state);
    hapticFeedback('success', state.settings.haptics);
    render();
  });

  // Dismiss global notice
  document.getElementById('btn-dismiss-notice')?.addEventListener('click', () => {
    ui.globalNotice = '';
    render();
  });

  // Delete Entry Confirmation Modal
  document.getElementById('btn-cancel-delete-entry')?.addEventListener('click', () => {
    ui.confirmDeleteEntryId = null;
    render();
  });
  document.getElementById('delete-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'delete-modal-backdrop') {
      ui.confirmDeleteEntryId = null;
      render();
    }
  });
  document.getElementById('btn-confirm-delete-entry')?.addEventListener('click', () => {
    const biz = getActiveBusiness();
    if (!biz || !ui.confirmDeleteEntryId) return;
    const idx = biz.entries.findIndex((e) => e.id === ui.confirmDeleteEntryId);
    if (idx === -1) {
      ui.confirmDeleteEntryId = null;
      render();
      return;
    }
    const [removed] = biz.entries.splice(idx, 1);
    if (!Array.isArray(biz.deletedEntries)) biz.deletedEntries = [];
    biz.deletedEntries.push({ entry: removed, index: idx });
    if (biz.deletedEntries.length > 20) biz.deletedEntries.shift();
    ui.confirmDeleteEntryId = null;
    ui.globalNotice = `Asiento eliminado: "${removed.description || 'Asiento contable'}". Usa el botón Undo arriba para revertirlo.`;
    saveState(state);
    hapticFeedback('tap', state.settings.haptics);
    render();
  });

  // Bottom Navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.tab = btn.dataset.tab;
      ui.errorMsg = '';
      ui.successMsg = '';
      hapticFeedback('tap', state.settings.haptics);
      render();
      window.scrollTo({ top: 0 });
    });
  });

  // Resumen quick actions
  document.getElementById('btn-quick-go-diary')?.addEventListener('click', () => { ui.tab = 'diario'; render(); });
  document.getElementById('btn-quick-go-stmt')?.addEventListener('click', () => { ui.tab = 'estados'; render(); });
  document.getElementById('btn-load-sample')?.addEventListener('click', () => {
    const biz = getActiveBusiness();
    if (!biz) return;
    biz.entries = buildSampleEntries(biz);
    saveState(state);
    hapticFeedback('success', state.settings.haptics);
    render();
  });

  // Diario mode switch
  document.querySelectorAll('.dmode-btn').forEach((b) => b.addEventListener('click', () => {
    ui.diaryMode = b.dataset.dmode;
    ui.errorMsg = '';
    ui.successMsg = '';
    render();
  }));

  // Quick Entry Form
  const qForm = document.getElementById('quick-entry-form');
  if (qForm) {
    const syncQuickDraft = () => {
      ui.quickDraft = {
        type: document.getElementById('q-type')?.value || ui.quickDraft.type,
        date: document.getElementById('q-date')?.value || todayISO(),
        description: document.getElementById('q-desc')?.value || '',
        amount: document.getElementById('q-amt')?.value || '',
        paymentMethod: document.getElementById('q-pay')?.value || ui.quickDraft.paymentMethod,
        applyVat: document.getElementById('q-vat') ? document.getElementById('q-vat').checked : ui.quickDraft.applyVat,
        costOfGoods: document.getElementById('q-cogs')?.value || ''
      };
    };
    document.getElementById('q-type')?.addEventListener('change', () => { syncQuickDraft(); render(); });
    document.getElementById('q-vat')?.addEventListener('change', () => { syncQuickDraft(); render(); });
    document.getElementById('q-amt')?.addEventListener('change', () => { syncQuickDraft(); render(); });

    qForm.addEventListener('submit', (e) => {
      e.preventDefault();
      syncQuickDraft();
      const biz = getActiveBusiness();
      const res = buildQuickTemplateEntry(biz, ui.quickDraft.type, ui.quickDraft);
      if (!res.ok) {
        ui.errorMsg = res.error;
        ui.successMsg = '';
        hapticFeedback('error', state.settings.haptics);
        render();
        return;
      }
      biz.entries.push(res.entry);
      saveState(state);
      ui.errorMsg = '';
      ui.successMsg = `Asiento registrado en ${biz.name}.`;
      ui.quickDraft.description = '';
      ui.quickDraft.amount = '';
      ui.quickDraft.costOfGoods = '';
      hapticFeedback('success', state.settings.haptics);
      render();
    });
  }

  // Manual Double-Entry Form
  const mForm = document.getElementById('manual-entry-form');
  if (mForm) {
    const updateManualLive = () => {
      const biz = getActiveBusiness();
      const c = biz?.currency || '$';
      const td = r2(ui.manualLines.filter((l) => l.side === 'debe').reduce((s, l) => s + (Number(l.amount) || 0), 0));
      const th = r2(ui.manualLines.filter((l) => l.side === 'haber').reduce((s, l) => s + (Number(l.amount) || 0), 0));
      const ok = td > 0 && Math.abs(td - th) <= 0.01;
      const tdEl = document.getElementById('m-total-debe');
      const thEl = document.getElementById('m-total-haber');
      const badge = document.getElementById('m-balance-badge');
      const btn = document.getElementById('btn-save-manual');
      if (tdEl) tdEl.textContent = fmtMoney(td, c);
      if (thEl) thEl.textContent = fmtMoney(th, c);
      if (badge) {
        badge.textContent = ok ? 'Cuadrado ✓' : 'Debe ≠ Haber';
        badge.className = `badge ${ok ? 'ok' : 'neutral'}`;
      }
      if (btn) btn.disabled = !ok;
    };

    document.querySelectorAll('.macc').forEach((s) => s.addEventListener('change', (e) => {
      ui.manualLines[Number(s.dataset.macc)].accountCode = e.target.value;
    }));
    document.querySelectorAll('.mside').forEach((s) => s.addEventListener('change', (e) => {
      ui.manualLines[Number(s.dataset.mside)].side = e.target.value;
      updateManualLive();
    }));
    document.querySelectorAll('.mamt').forEach((inp) => inp.addEventListener('input', (e) => {
      ui.manualLines[Number(inp.dataset.mamt)].amount = e.target.value;
      updateManualLive();
    }));
    document.querySelectorAll('.rm-mline').forEach((btn) => btn.addEventListener('click', () => {
      ui.manualLines.splice(Number(btn.dataset.rmLine), 1);
      render();
    }));
    document.getElementById('btn-add-mline')?.addEventListener('click', () => {
      ui.manualLines.push({ accountCode: '2102', side: 'haber', amount: '' });
      render();
    });

    mForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const biz = getActiveBusiness();
      const lines = ui.manualLines.map((l) => ({
        accountCode: l.accountCode,
        debe: l.side === 'debe' ? Number(l.amount) || 0 : 0,
        haber: l.side === 'haber' ? Number(l.amount) || 0 : 0
      }));
      const check = validateJournalEntry(lines);
      if (!check.ok) {
        ui.errorMsg = check.error;
        ui.successMsg = '';
        hapticFeedback('error', state.settings.haptics);
        render();
        return;
      }
      biz.entries.push({
        id: uid('ent'),
        date: document.getElementById('m-date').value || todayISO(),
        description: document.getElementById('m-desc').value.trim(),
        lines: check.lines
      });
      saveState(state);
      ui.errorMsg = '';
      ui.successMsg = 'Asiento manual guardado y mayorizado.';
      ui.manualLines = [
        { accountCode: '1102', side: 'debe', amount: '' },
        { accountCode: '4101', side: 'haber', amount: '' }
      ];
      hapticFeedback('success', state.settings.haptics);
      render();
    });
  }

  // Delete journal entry (opens confirmation modal)
  document.querySelectorAll('.del-entry-btn').forEach((btn) => btn.addEventListener('click', () => {
    ui.confirmDeleteEntryId = btn.dataset.delEntry;
    ui.globalNotice = '';
    hapticFeedback('tap', state.settings.haptics);
    render();
  }));

  // Books subtabs & add account
  document.querySelectorAll('.bsub-btn').forEach((b) => b.addEventListener('click', () => {
    ui.booksSubtab = b.dataset.bsub;
    render();
  }));

  document.getElementById('add-account-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const biz = getActiveBusiness();
    const code = document.getElementById('na-code').value.trim();
    const name = document.getElementById('na-name').value.trim();
    const catId = document.getElementById('na-cat').value;
    const cat = ACCOUNT_CATEGORIES.find((x) => x.id === catId) || ACCOUNT_CATEGORIES[0];
    if (!code || !name) return;
    if (biz.accounts.some((a) => a.code === code)) return;
    biz.accounts.push({ code, name, category: cat.id, nature: cat.nature });
    biz.accounts.sort((a, b) => a.code.localeCompare(b.code));
    saveState(state);
    hapticFeedback('success', state.settings.haptics);
    render();
  });

  // Financial Statements subtabs & export
  document.querySelectorAll('.ssub-btn').forEach((b) => b.addEventListener('click', () => {
    ui.stmtSubtab = b.dataset.ssub;
    render();
  }));

  document.getElementById('btn-print-stmt')?.addEventListener('click', () => window.print());
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    const biz = getActiveBusiness();
    const report = computeLedgerAndStatements(biz);
    const csv = exportStatementsCSV(biz, report);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Estados_Financieros_${biz.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Multi-business management
  document.getElementById('btn-new-biz')?.addEventListener('click', () => {
    ui.editingBizId = 'new';
    ui.successMsg = '';
    render();
  });
  document.getElementById('btn-cancel-biz-edit')?.addEventListener('click', () => {
    ui.editingBizId = null;
    render();
  });
  document.querySelectorAll('.select-biz-btn').forEach((b) => b.addEventListener('click', () => {
    state.activeBusinessId = b.dataset.selectBiz;
    saveState(state);
    ui.tab = 'resumen';
    ui.globalNotice = '';
    ui.confirmDeleteEntryId = null;
    hapticFeedback('tap', state.settings.haptics);
    render();
  }));
  document.querySelectorAll('.edit-biz-btn').forEach((b) => b.addEventListener('click', () => {
    ui.editingBizId = b.dataset.editBiz;
    render();
  }));
  document.querySelectorAll('.del-biz-btn').forEach((b) => b.addEventListener('click', () => {
    if (state.businesses.length <= 1) return;
    state.businesses = state.businesses.filter((x) => x.id !== b.dataset.delBiz);
    if (state.activeBusinessId === b.dataset.delBiz) state.activeBusinessId = state.businesses[0].id;
    saveState(state);
    render();
  }));

  document.getElementById('biz-editor-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('bf-name').value.trim(),
      sector: document.getElementById('bf-sector').value.trim(),
      periodLabel: document.getElementById('bf-period').value.trim(),
      currency: document.getElementById('bf-currency').value,
      vatName: document.getElementById('bf-vat-name').value.trim() || 'IVA',
      vatRate: Math.max(0, Number(document.getElementById('bf-vat-rate').value) || 0),
      incomeTaxName: document.getElementById('bf-inc-name').value.trim() || 'Impuesto de Renta',
      incomeTaxRate: Math.max(0, Number(document.getElementById('bf-inc-rate').value) || 0)
    };
    if (ui.editingBizId === 'new') {
      const nb = createBusiness(payload);
      state.businesses.push(nb);
      state.activeBusinessId = nb.id;
      ui.successMsg = `Negocio "${nb.name}" creado con contabilidad independiente.`;
    } else {
      const target = state.businesses.find((b) => b.id === ui.editingBizId);
      if (target) {
        Object.assign(target, payload);
        syncBusinessTaxAccountNames(target);
        ui.successMsg = `Configuración de "${target.name}" actualizada.`;
      }
    }
    ui.editingBizId = null;
    saveState(state);
    hapticFeedback('success', state.settings.haptics);
    render();
  });

  // User profile form
  document.getElementById('user-profile-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('up-country').value;
    const co = COUNTRIES.find((x) => x.code === code) || COUNTRIES[0];
    state.profile = {
      ...state.profile,
      name: document.getElementById('up-name').value.trim() || state.profile.name,
      birthDate: document.getElementById('up-birth').value || state.profile.birthDate,
      countryCode: co.code,
      countryName: co.name
    };
    state.settings.theme = document.getElementById('up-theme').value;
    saveState(state);
    ui.successMsg = 'Perfil y apariencia actualizados.';
    hapticFeedback('success', state.settings.haptics);
    render();
  });

  document.getElementById('btn-reset-all')?.addEventListener('click', () => {
    resetStorage();
    state = defaultState();
    ui.screen = 'onboarding';
    ui.tab = 'resumen';
    ui.editingBizId = null;
    ui.confirmDeleteEntryId = null;
    ui.globalNotice = '';
    render();
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.confirmDeleteEntryId) {
    ui.confirmDeleteEntryId = null;
    render();
  }
});

initNativeShell(() => {
  if (ui.confirmDeleteEntryId) {
    ui.confirmDeleteEntryId = null;
    render();
    return true;
  }
  if (ui.editingBizId) {
    ui.editingBizId = null;
    render();
    return true;
  }
  if (ui.screen === 'app' && ui.tab !== 'resumen') {
    ui.tab = 'resumen';
    render();
    return true;
  }
  return false;
}, getActiveAccentColor());

render();
