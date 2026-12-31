import { fmtNum, r2, todayISO, uid } from './storage.js';

export const ACCOUNT_CATEGORIES = [
  { id: 'asset_current', label: 'Activo Corriente', section: 'Sección 4.5', nature: 'debit' },
  { id: 'asset_noncurrent', label: 'Activo No Corriente', section: 'Sección 4.6 / 17', nature: 'debit' },
  { id: 'liability_current', label: 'Pasivo Corriente', section: 'Sección 4.7', nature: 'credit' },
  { id: 'liability_noncurrent', label: 'Pasivo No Corriente', section: 'Sección 4.8', nature: 'credit' },
  { id: 'equity', label: 'Patrimonio', section: 'Sección 6', nature: 'credit' },
  { id: 'revenue', label: 'Ingresos', section: 'Sección 23', nature: 'credit' },
  { id: 'cost', label: 'Costo de Ventas', section: 'Sección 5 / 13', nature: 'debit' },
  { id: 'expense', label: 'Gastos Operativos', section: 'Sección 5', nature: 'debit' }
];

export function buildDefaultChartOfAccounts(vatName = 'IVA', incomeTaxName = 'Impuesto de Renta') {
  const vat = (vatName || 'IVA').trim();
  const inc = (incomeTaxName || 'Impuesto de Renta').trim();
  return [
    // Activo Corriente
    { code: '1101', name: 'Efectivo y Equivalentes', category: 'asset_current', nature: 'debit' },
    { code: '1102', name: 'Bancos', category: 'asset_current', nature: 'debit' },
    { code: '1103', name: 'Cuentas por Cobrar Comerciales', category: 'asset_current', nature: 'debit' },
    { code: '1104', name: 'Inventarios de Mercadería', category: 'asset_current', nature: 'debit' },
    { code: '1105', name: `${vat} Crédito Fiscal`, category: 'asset_current', nature: 'debit', systemRole: 'vat_credit' },
    { code: '1106', name: 'Gastos Pagados por Anticipado', category: 'asset_current', nature: 'debit' },

    // Activo No Corriente
    { code: '1201', name: 'Propiedades, Planta y Equipo', category: 'asset_noncurrent', nature: 'debit' },
    { code: '1202', name: 'Mobiliario y Equipo de Oficina', category: 'asset_noncurrent', nature: 'debit' },
    { code: '1203', name: 'Vehículos y Equipo de Transporte', category: 'asset_noncurrent', nature: 'debit' },
    { code: '1204', name: 'Activos Intangibles (Software)', category: 'asset_noncurrent', nature: 'debit' },
    { code: '1209', name: '(-) Depreciación Acumulada', category: 'asset_noncurrent', nature: 'credit', isContra: true },

    // Pasivo Corriente
    { code: '2101', name: 'Cuentas por Pagar a Proveedores', category: 'liability_current', nature: 'credit' },
    { code: '2102', name: `${vat} por Pagar (Débito Fiscal)`, category: 'liability_current', nature: 'credit', systemRole: 'vat_debit' },
    { code: '2103', name: 'Salarios y Cargas por Pagar', category: 'liability_current', nature: 'credit' },
    { code: '2104', name: 'Préstamos a Corto Plazo', category: 'liability_current', nature: 'credit' },
    { code: '2105', name: `${inc} por Pagar`, category: 'liability_current', nature: 'credit', systemRole: 'income_tax_payable' },

    // Pasivo No Corriente
    { code: '2201', name: 'Préstamos Bancarios a Largo Plazo', category: 'liability_noncurrent', nature: 'credit' },
    { code: '2202', name: 'Hipotecas y Arrendamientos LP', category: 'liability_noncurrent', nature: 'credit' },

    // Patrimonio
    { code: '3101', name: 'Capital Social', category: 'equity', nature: 'credit' },
    { code: '3102', name: 'Aportes Adicionales de Socios', category: 'equity', nature: 'credit' },
    { code: '3201', name: 'Resultados Acumulados', category: 'equity', nature: 'credit' },

    // Ingresos
    { code: '4101', name: 'Ingresos por Ventas de Mercadería', category: 'revenue', nature: 'credit' },
    { code: '4102', name: 'Ingresos por Prestación de Servicios', category: 'revenue', nature: 'credit' },
    { code: '4201', name: 'Otros Ingresos', category: 'revenue', nature: 'credit' },

    // Costo de Ventas
    { code: '5101', name: 'Costo de Ventas', category: 'cost', nature: 'debit' },

    // Gastos Operativos
    { code: '5201', name: 'Gasto por Salarios y Beneficios', category: 'expense', nature: 'debit' },
    { code: '5202', name: 'Gasto por Alquiler', category: 'expense', nature: 'debit' },
    { code: '5203', name: 'Gasto por Servicios Públicos', category: 'expense', nature: 'debit' },
    { code: '5204', name: 'Gasto por Publicidad y Ventas', category: 'expense', nature: 'debit' },
    { code: '5205', name: 'Gasto por Depreciación', category: 'expense', nature: 'debit' },
    { code: '5206', name: 'Gastos Financieros (Intereses)', category: 'expense', nature: 'debit' },
    { code: '5207', name: 'Otros Gastos Administrativos', category: 'expense', nature: 'debit' }
  ];
}

export function createBusiness({
  name,
  sector = 'Comercio / Servicios',
  currency = '$',
  vatName = 'IVA',
  vatRate = 13,
  incomeTaxName = 'Impuesto sobre la Renta',
  incomeTaxRate = 30,
  periodLabel = ''
}) {
  const nowYear = new Date().getFullYear();
  return {
    id: uid('biz'),
    name: (name || 'Mi PYME').trim(),
    sector: (sector || 'Comercio / Servicios').trim(),
    currency: currency || '$',
    vatName: (vatName || 'IVA').trim(),
    vatRate: Math.max(0, Number(vatRate) || 0),
    incomeTaxName: (incomeTaxName || 'Impuesto de Renta').trim(),
    incomeTaxRate: Math.max(0, Number(incomeTaxRate) || 0),
    periodLabel: periodLabel || `Periodo Fiscal ${nowYear}`,
    createdAt: todayISO(),
    accounts: buildDefaultChartOfAccounts(vatName, incomeTaxName),
    entries: [],
    deletedEntries: []
  };
}

export function syncBusinessTaxAccountNames(business) {
  const vat = (business.vatName || 'IVA').trim();
  const inc = (business.incomeTaxName || 'Impuesto de Renta').trim();
  business.accounts.forEach((acc) => {
    if (acc.systemRole === 'vat_credit' || acc.code === '1105') acc.name = `${vat} Crédito Fiscal`;
    if (acc.systemRole === 'vat_debit' || acc.code === '2102') acc.name = `${vat} por Pagar (Débito Fiscal)`;
    if (acc.systemRole === 'income_tax_payable' || acc.code === '2105') acc.name = `${inc} por Pagar`;
  });
}

export function validateJournalEntry(lines) {
  const validLines = (lines || [])
    .map((l) => ({
      accountCode: String(l.accountCode || '').trim(),
      debe: r2(Math.max(0, Number(l.debe) || 0)),
      haber: r2(Math.max(0, Number(l.haber) || 0))
    }))
    .filter((l) => l.accountCode && (l.debe > 0 || l.haber > 0));

  if (validLines.length < 2) {
    return { ok: false, error: 'Un asiento requiere al menos 2 cuentas con montos mayores a 0.' };
  }
  const hasBoth = validLines.some((l) => l.debe > 0 && l.haber > 0);
  if (hasBoth) {
    return { ok: false, error: 'Cada línea debe registrar monto solo en Debe o solo en Haber.' };
  }
  const totalDebe = r2(validLines.reduce((s, l) => s + l.debe, 0));
  const totalHaber = r2(validLines.reduce((s, l) => s + l.haber, 0));
  if (totalDebe <= 0 || Math.abs(totalDebe - totalHaber) > 0.01) {
    return { ok: false, error: `El asiento no cuadra: Debe (${fmtNum(totalDebe)}) ≠ Haber (${fmtNum(totalHaber)}).` };
  }
  return { ok: true, lines: validLines, totalDebe, totalHaber };
}

/**
 * Quick SME entry builder with automatic VAT calculation.
 */
export function buildQuickTemplateEntry(business, type, { date, description, amount, applyVat, paymentMethod = 'cash', costOfGoods = 0 }) {
  const base = r2(Math.max(0, Number(amount) || 0));
  if (base <= 0) return { ok: false, error: 'Ingresa un monto mayor a 0.' };

  const vatRate = Number(business.vatRate) || 0;
  const vatAmt = applyVat && vatRate > 0 ? r2((base * vatRate) / 100) : 0;
  const total = r2(base + vatAmt);
  const cashCode = paymentMethod === 'bank' ? '1102' : '1101';
  const entryDate = date || todayISO();

  let lines = [];
  let defaultDesc = description?.trim() || '';

  if (type === 'capital') {
    defaultDesc = defaultDesc || 'Aporte de capital social';
    lines = [
      { accountCode: cashCode, debe: base, haber: 0 },
      { accountCode: '3101', debe: 0, haber: base }
    ];
  } else if (type === 'sale_cash') {
    defaultDesc = defaultDesc || 'Venta de contado';
    lines = [
      { accountCode: cashCode, debe: total, haber: 0 },
      { accountCode: '4101', debe: 0, haber: base }
    ];
    if (vatAmt > 0) lines.push({ accountCode: '2102', debe: 0, haber: vatAmt });
    const cogs = r2(Math.max(0, Number(costOfGoods) || 0));
    if (cogs > 0) {
      lines.push({ accountCode: '5101', debe: cogs, haber: 0 });
      lines.push({ accountCode: '1104', debe: 0, haber: cogs });
    }
  } else if (type === 'sale_credit') {
    defaultDesc = defaultDesc || 'Venta al crédito';
    lines = [
      { accountCode: '1103', debe: total, haber: 0 },
      { accountCode: '4102', debe: 0, haber: base }
    ];
    if (vatAmt > 0) lines.push({ accountCode: '2102', debe: 0, haber: vatAmt });
  } else if (type === 'buy_inventory') {
    defaultDesc = defaultDesc || 'Compra de inventario';
    const payCode = paymentMethod === 'credit' ? '2101' : cashCode;
    lines = [{ accountCode: '1104', debe: base, haber: 0 }];
    if (vatAmt > 0) lines.push({ accountCode: '1105', debe: vatAmt, haber: 0 });
    lines.push({ accountCode: payCode, debe: 0, haber: total });
  } else if (type === 'expense') {
    defaultDesc = defaultDesc || 'Pago de gasto operativo';
    const payCode = paymentMethod === 'credit' ? '2101' : cashCode;
    lines = [{ accountCode: '5202', debe: base, haber: 0 }];
    if (vatAmt > 0) lines.push({ accountCode: '1105', debe: vatAmt, haber: 0 });
    lines.push({ accountCode: payCode, debe: 0, haber: total });
  } else if (type === 'buy_asset') {
    defaultDesc = defaultDesc || 'Compra de mobiliario / equipo';
    const payCode = paymentMethod === 'credit' ? '2201' : cashCode;
    lines = [{ accountCode: '1202', debe: base, haber: 0 }];
    if (vatAmt > 0) lines.push({ accountCode: '1105', debe: vatAmt, haber: 0 });
    lines.push({ accountCode: payCode, debe: 0, haber: total });
  } else if (type === 'collect_ar') {
    defaultDesc = defaultDesc || 'Cobro a cliente (Cuenta por Cobrar)';
    lines = [
      { accountCode: cashCode, debe: base, haber: 0 },
      { accountCode: '1103', debe: 0, haber: base }
    ];
  } else if (type === 'pay_ap') {
    defaultDesc = defaultDesc || 'Pago a proveedor (Cuenta por Pagar)';
    lines = [
      { accountCode: '2101', debe: base, haber: 0 },
      { accountCode: cashCode, debe: 0, haber: base }
    ];
  } else {
    return { ok: false, error: 'Tipo de operación no reconocido.' };
  }

  const check = validateJournalEntry(lines);
  if (!check.ok) return check;
  return {
    ok: true,
    entry: {
      id: uid('ent'),
      date: entryDate,
      description: defaultDesc,
      lines: check.lines
    }
  };
}

export function buildSampleEntries(business) {
  const d = todayISO();
  const vatRate = Number(business.vatRate) || 0;
  const v = (base) => r2((base * vatRate) / 100);

  const raw = [
    {
      date: d,
      description: 'Aporte inicial de capital de socios en bancos',
      lines: [
        { accountCode: '1102', debe: 15000, haber: 0 },
        { accountCode: '3101', debe: 0, haber: 15000 }
      ]
    },
    {
      date: d,
      description: 'Compra de mobiliario y equipo de oficina de contado',
      lines: [
        { accountCode: '1202', debe: 4000, haber: 0 },
        ...(vatRate > 0 ? [{ accountCode: '1105', debe: v(4000), haber: 0 }] : []),
        { accountCode: '1102', debe: 0, haber: r2(4000 + v(4000)) }
      ]
    },
    {
      date: d,
      description: 'Compra de inventario de mercadería al crédito (30 días)',
      lines: [
        { accountCode: '1104', debe: 5000, haber: 0 },
        ...(vatRate > 0 ? [{ accountCode: '1105', debe: v(5000), haber: 0 }] : []),
        { accountCode: '2101', debe: 0, haber: r2(5000 + v(5000)) }
      ]
    },
    {
      date: d,
      description: 'Venta de mercadería de contado y costo de ventas',
      lines: [
        { accountCode: '1102', debe: r2(8000 + v(8000)), haber: 0 },
        { accountCode: '4101', debe: 0, haber: 8000 },
        ...(vatRate > 0 ? [{ accountCode: '2102', debe: 0, haber: v(8000) }] : []),
        { accountCode: '5101', debe: 3200, haber: 0 },
        { accountCode: '1104', debe: 0, haber: 3200 }
      ]
    },
    {
      date: d,
      description: 'Facturación de servicios profesionales al crédito',
      lines: [
        { accountCode: '1103', debe: r2(3000 + v(3000)), haber: 0 },
        { accountCode: '4102', debe: 0, haber: 3000 },
        ...(vatRate > 0 ? [{ accountCode: '2102', debe: 0, haber: v(3000) }] : [])
      ]
    },
    {
      date: d,
      description: 'Pago de alquiler y servicios públicos del mes',
      lines: [
        { accountCode: '5202', debe: 1200, haber: 0 },
        { accountCode: '5203', debe: 600, haber: 0 },
        { accountCode: '1102', debe: 0, haber: 1800 }
      ]
    }
  ];

  return raw.map((item) => ({
    id: uid('ent'),
    date: item.date,
    description: item.description,
    lines: item.lines
  }));
}

/**
 * Full NIIF para PYMES Accounting Engine:
 * Produces Libro Mayor (T-Accounts), Balance de Comprobación,
 * Estado del Resultado Integral (Sección 5 & 29),
 * Estado de Situación Financiera (Sección 4),
 * Estado de Cambios en el Patrimonio (Sección 6),
 * and Tax Summary.
 */
export function computeLedgerAndStatements(business) {
  const accountMap = new Map();
  (business.accounts || []).forEach((acc) => {
    accountMap.set(acc.code, {
      ...acc,
      totalDebe: 0,
      totalHaber: 0,
      movements: []
    });
  });

  (business.entries || []).forEach((entry) => {
    (entry.lines || []).forEach((line) => {
      let acc = accountMap.get(line.accountCode);
      if (!acc) {
        acc = {
          code: line.accountCode,
          name: `Cuenta ${line.accountCode}`,
          category: 'expense',
          nature: 'debit',
          totalDebe: 0,
          totalHaber: 0,
          movements: []
        };
        accountMap.set(line.accountCode, acc);
      }
      const d = r2(line.debe || 0);
      const h = r2(line.haber || 0);
      acc.totalDebe = r2(acc.totalDebe + d);
      acc.totalHaber = r2(acc.totalHaber + h);
      acc.movements.push({
        entryId: entry.id,
        date: entry.date,
        description: entry.description,
        debe: d,
        haber: h
      });
    });
  });

  // Compute natural balance + Trial Balance columns
  const ledger = [];
  let trialTotalDebe = 0;
  let trialTotalHaber = 0;

  accountMap.forEach((acc) => {
    if (acc.movements.length === 0) return;
    const netDebit = r2(acc.totalDebe - acc.totalHaber);
    const debitBalance = netDebit > 0 ? netDebit : 0;
    const creditBalance = netDebit < 0 ? r2(-netDebit) : 0;
    trialTotalDebe = r2(trialTotalDebe + debitBalance);
    trialTotalHaber = r2(trialTotalHaber + creditBalance);

    // Signed balance in natural direction of its category
    const signedBalance = acc.nature === 'debit' ? netDebit : r2(-netDebit);
    ledger.push({
      ...acc,
      debitBalance,
      creditBalance,
      signedBalance
    });
  });

  ledger.sort((a, b) => a.code.localeCompare(b.code));

  const byCat = (cat) => ledger.filter((a) => a.category === cat);

  // 1. Estado del Resultado Integral (NIIF Sección 5 & 29)
  const revenues = byCat('revenue');
  const costs = byCat('cost');
  const expenses = byCat('expense');

  const totalRevenue = r2(revenues.reduce((s, a) => s + a.signedBalance, 0));
  const totalCost = r2(costs.reduce((s, a) => s + a.signedBalance, 0));
  const grossProfit = r2(totalRevenue - totalCost);
  const totalExpenses = r2(expenses.reduce((s, a) => s + a.signedBalance, 0));
  const preTaxProfit = r2(grossProfit - totalExpenses);

  const incRate = Math.max(0, Number(business.incomeTaxRate) || 0);
  const incomeTaxProvision = preTaxProfit > 0 ? r2((preTaxProfit * incRate) / 100) : 0;
  const netProfit = r2(preTaxProfit - incomeTaxProvision);

  // 2. Estado de Situación Financiera (NIIF Sección 4)
  // For contra-assets (nature === 'credit' inside asset_noncurrent), presentation value is negative!
  const mapAssetRow = (a) => ({
    code: a.code,
    name: a.name,
    amount: a.nature === 'debit' ? a.signedBalance : r2(-a.signedBalance)
  });

  const currentAssets = byCat('asset_current').map(mapAssetRow);
  const nonCurrentAssets = byCat('asset_noncurrent').map(mapAssetRow);
  const totalCurrentAssets = r2(currentAssets.reduce((s, a) => s + a.amount, 0));
  const totalNonCurrentAssets = r2(nonCurrentAssets.reduce((s, a) => s + a.amount, 0));
  const totalAssets = r2(totalCurrentAssets + totalNonCurrentAssets);

  const mapLiabEqRow = (a) => ({
    code: a.code,
    name: a.name,
    amount: a.nature === 'credit' ? a.signedBalance : r2(-a.signedBalance)
  });

  const currentLiabilities = byCat('liability_current').map(mapLiabEqRow);
  if (incomeTaxProvision > 0) {
    currentLiabilities.push({
      code: '2105*',
      name: `${business.incomeTaxName} por Pagar (Provisión ${incRate}%)`,
      amount: incomeTaxProvision,
      isAutoProvision: true
    });
  }
  const nonCurrentLiabilities = byCat('liability_noncurrent').map(mapLiabEqRow);

  const totalCurrentLiabilities = r2(currentLiabilities.reduce((s, a) => s + a.amount, 0));
  const totalNonCurrentLiabilities = r2(nonCurrentLiabilities.reduce((s, a) => s + a.amount, 0));
  const totalLiabilities = r2(totalCurrentLiabilities + totalNonCurrentLiabilities);

  const equityRows = byCat('equity').map(mapLiabEqRow);
  const baseEquity = r2(equityRows.reduce((s, a) => s + a.amount, 0));
  if (netProfit !== 0 || (business.entries || []).length > 0) {
    equityRows.push({
      code: '3202*',
      name: netProfit >= 0 ? 'Utilidad Neta del Periodo' : 'Pérdida Neta del Periodo',
      amount: netProfit,
      isAutoResult: true
    });
  }
  const totalEquity = r2(baseEquity + netProfit);
  const totalLiabilitiesAndEquity = r2(totalLiabilities + totalEquity);
  const balanceDiff = r2(totalAssets - totalLiabilitiesAndEquity);
  const balanceCheckOk = Math.abs(balanceDiff) <= 0.02;

  // 3. Tax summary (VAT Débito vs Crédito)
  const vatDebitAcc = ledger.find((a) => a.systemRole === 'vat_debit' || a.code === '2102');
  const vatCreditAcc = ledger.find((a) => a.systemRole === 'vat_credit' || a.code === '1105');
  const vatDebit = vatDebitAcc ? vatDebitAcc.signedBalance : 0;
  const vatCredit = vatCreditAcc ? vatCreditAcc.signedBalance : 0;
  const vatNetPayable = r2(vatDebit - vatCredit);

  // Cash summary
  const cashAcc = ledger.find((a) => a.code === '1101');
  const bankAcc = ledger.find((a) => a.code === '1102');
  const totalCash = r2((cashAcc ? cashAcc.signedBalance : 0) + (bankAcc ? bankAcc.signedBalance : 0));

  // 4. Estado de Flujos de Efectivo (NIIF para PYMES · Sección 7 — Método Directo)
  const CASH_CODES = new Set(['1101', '1102']);
  const opMap = new Map();
  const invMap = new Map();
  const finMap = new Map();
  const addFlow = (map, label, amt) => {
    map.set(label, r2((map.get(label) || 0) + amt));
  };

  (business.entries || []).forEach((entry) => {
    const lines = entry.lines || [];
    const cashDelta = r2(
      lines
        .filter((l) => CASH_CODES.has(l.accountCode))
        .reduce((s, l) => s + (Number(l.debe) || 0) - (Number(l.haber) || 0), 0)
    );
    if (Math.abs(cashDelta) < 0.005) return; // Non-cash or internal Cash <-> Bank transfer

    let nonCash = lines.filter((l) => !CASH_CODES.has(l.accountCode));

    // Ignore internal non-cash COGS (5101 debe) / Inventory (1104 haber) pair inside a cash sale entry
    const cogsIdx = nonCash.findIndex((l) => l.accountCode === '5101' && Number(l.debe) > 0);
    const invOutIdx = cogsIdx >= 0
      ? nonCash.findIndex((l) => l.accountCode === '1104' && Math.abs((Number(l.haber) || 0) - (Number(nonCash[cogsIdx].debe) || 0)) <= 0.01)
      : -1;
    if (cogsIdx >= 0 && invOutIdx >= 0) {
      nonCash = nonCash.filter((_, i) => i !== cogsIdx && i !== invOutIdx);
    }

    nonCash.forEach((l) => {
      const flow = r2((Number(l.haber) || 0) - (Number(l.debe) || 0));
      if (Math.abs(flow) < 0.005) return;
      const acc = accountMap.get(l.accountCode);
      const cat = acc?.category || 'expense';
      const code = l.accountCode;

      if (cat === 'asset_noncurrent') {
        const lbl = flow < 0
          ? 'Adquisición de propiedades, planta y equipo / intangibles'
          : 'Cobros por venta de activos no corrientes';
        addFlow(invMap, lbl, flow);
      } else if (cat === 'equity') {
        const lbl = flow >= 0
          ? 'Aportes de capital de socios'
          : 'Retiros de socios / dividendos pagados';
        addFlow(finMap, lbl, flow);
      } else if (cat === 'liability_noncurrent' || code === '2104') {
        const lbl = flow >= 0
          ? 'Obtención de préstamos financieros'
          : 'Amortización / pago de préstamos financieros';
        addFlow(finMap, lbl, flow);
      } else {
        let lbl = 'Otros flujos de operación';
        if (cat === 'revenue' || code === '1103') {
          lbl = 'Cobros procedentes de ventas y clientes';
        } else if (code === '1104' || code === '5101' || code === '2101') {
          lbl = 'Pagos a proveedores y compras de inventario';
        } else if (cat === 'expense' || code === '1106' || code === '2103') {
          lbl = 'Pagos de gastos operativos y personal';
        } else if (code === '1105' || code === '2102' || code === '2105') {
          lbl = `Flujos netos de impuestos (${business.vatName} / ${business.incomeTaxName})`;
        }
        addFlow(opMap, lbl, flow);
      }
    });
  });

  const toItems = (map) =>
    Array.from(map.entries())
      .map(([label, amount]) => ({ label, amount: r2(amount) }))
      .filter((it) => Math.abs(it.amount) >= 0.01);

  const operatingItems = toItems(opMap);
  const investingItems = toItems(invMap);
  const financingItems = toItems(finMap);

  const operatingTotal = r2(operatingItems.reduce((s, i) => s + i.amount, 0));
  const investingTotal = r2(investingItems.reduce((s, i) => s + i.amount, 0));
  const financingTotal = r2(financingItems.reduce((s, i) => s + i.amount, 0));
  const netCashChange = r2(operatingTotal + investingTotal + financingTotal);
  const cashFlowReconciled = Math.abs(netCashChange - totalCash) <= 0.02;

  return {
    ledger,
    trialBalance: {
      rows: ledger,
      totalDebe: trialTotalDebe,
      totalHaber: trialTotalHaber,
      isBalanced: Math.abs(trialTotalDebe - trialTotalHaber) <= 0.02
    },
    incomeStatement: {
      revenues,
      costs,
      expenses,
      totalRevenue,
      totalCost,
      grossProfit,
      totalExpenses,
      preTaxProfit,
      incomeTaxProvision,
      netProfit
    },
    balanceSheet: {
      currentAssets,
      nonCurrentAssets,
      totalCurrentAssets,
      totalNonCurrentAssets,
      totalAssets,
      currentLiabilities,
      nonCurrentLiabilities,
      totalCurrentLiabilities,
      totalNonCurrentLiabilities,
      totalLiabilities,
      equityRows,
      baseEquity,
      totalEquity,
      totalLiabilitiesAndEquity,
      balanceDiff,
      balanceCheckOk
    },
    cashFlow: {
      operatingItems,
      investingItems,
      financingItems,
      operatingTotal,
      investingTotal,
      financingTotal,
      openingCash: 0,
      netCashChange,
      closingCash: totalCash,
      reconciled: cashFlowReconciled
    },
    taxSummary: {
      vatDebit,
      vatCredit,
      vatNetPayable,
      incomeTaxProvision
    },
    kpis: {
      totalCash,
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalRevenue,
      netProfit
    }
  };
}

export function exportStatementsCSV(business, report) {
  const cf = report.cashFlow;
  const rows = [
    ['ACCOUNTI CONTROL — ESTADOS FINANCIEROS NIIF PARA PYMES'],
    ['Negocio', business.name],
    ['Periodo', business.periodLabel],
    ['Moneda', business.currency.trim()],
    ['Impuesto Ventas', `${business.vatName} (${business.vatRate}%)`],
    ['Impuesto Renta', `${business.incomeTaxName} (${business.incomeTaxRate}%)`],
    [],
    ['ESTADO DEL RESULTADO INTEGRAL (NIIF SECCIÓN 5 Y 29)', 'MONTO'],
    ['Ingresos Totales', report.incomeStatement.totalRevenue],
    ['(-) Costo de Ventas', -report.incomeStatement.totalCost],
    ['Utilidad Bruta', report.incomeStatement.grossProfit],
    ['(-) Gastos Operativos', -report.incomeStatement.totalExpenses],
    ['Utilidad antes de Impuestos', report.incomeStatement.preTaxProfit],
    [`(-) ${business.incomeTaxName} (${business.incomeTaxRate}%)`, -report.incomeStatement.incomeTaxProvision],
    ['UTILIDAD / PÉRDIDA NETA DEL PERIODO', report.incomeStatement.netProfit],
    [],
    ['ESTADO DE SITUACIÓN FINANCIERA (NIIF SECCIÓN 4)', 'MONTO'],
    ...report.balanceSheet.currentAssets.map((a) => [`Activo Corriente - ${a.code} ${a.name}`, a.amount]),
    ['Total Activos Corrientes', report.balanceSheet.totalCurrentAssets],
    ...report.balanceSheet.nonCurrentAssets.map((a) => [`Activo No Corriente - ${a.code} ${a.name}`, a.amount]),
    ['Total Activos No Corrientes', report.balanceSheet.totalNonCurrentAssets],
    ['TOTAL ACTIVOS', report.balanceSheet.totalAssets],
    ...report.balanceSheet.currentLiabilities.map((a) => [`Pasivo Corriente - ${a.code} ${a.name}`, a.amount]),
    ['Total Pasivos Corrientes', report.balanceSheet.totalCurrentLiabilities],
    ...report.balanceSheet.nonCurrentLiabilities.map((a) => [`Pasivo No Corriente - ${a.code} ${a.name}`, a.amount]),
    ['Total Pasivos No Corrientes', report.balanceSheet.totalNonCurrentLiabilities],
    ['TOTAL PASIVOS', report.balanceSheet.totalLiabilities],
    ...report.balanceSheet.equityRows.map((a) => [`Patrimonio - ${a.code} ${a.name}`, a.amount]),
    ['TOTAL PATRIMONIO', report.balanceSheet.totalEquity],
    ['TOTAL PASIVO + PATRIMONIO', report.balanceSheet.totalLiabilitiesAndEquity],
    [],
    ['ESTADO DE FLUJOS DE EFECTIVO (NIIF SECCIÓN 7 — MÉTODO DIRECTO)', 'MONTO'],
    ...cf.operatingItems.map((i) => [`Operación - ${i.label}`, i.amount]),
    ['Flujo Neto de Actividades de Operación', cf.operatingTotal],
    ...cf.investingItems.map((i) => [`Inversión - ${i.label}`, i.amount]),
    ['Flujo Neto de Actividades de Inversión', cf.investingTotal],
    ...cf.financingItems.map((i) => [`Financiación - ${i.label}`, i.amount]),
    ['Flujo Neto de Actividades de Financiación', cf.financingTotal],
    ['INCREMENTO / DISMINUCIÓN NETA DE EFECTIVO', cf.netCashChange],
    ['EFECTIVO Y EQUIVALENTES AL FINAL DEL PERIODO', cf.closingCash]
  ];

  return rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
}
