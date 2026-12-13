// Справочный расчёт налога с продажи цифровой валюты. Не налоговая консультация.

export const regimes = {
  person: [['ndfl', 'НДФЛ']],
  ip: [['usn6', 'УСН «доходы» 6%'], ['usn15', 'УСН «доходы минус расходы» 15%'], ['osn', 'Общая система (НДФЛ)']],
  company: [['usn6', 'УСН «доходы» 6%'], ['usn15', 'УСН «доходы минус расходы» 15%'], ['osn', 'Общая система (налог на прибыль)']],
};

const round = n => Math.round(n);

// Прогрессия: [[верхняя граница, ставка], ...], последняя граница Infinity
function progressive(base, scale) {
  let tax = 0, prev = 0;
  for (const [limit, rate] of scale) {
    if (base <= prev) break;
    tax += (Math.min(base, limit) - prev) * rate;
    prev = limit;
  }
  return tax;
}

export const NDFL_CRYPTO = [[2400000, 0.13], [Infinity, 0.15]];
export const NDFL_GENERAL = [[2400000, 0.13], [5000000, 0.15], [20000000, 0.18], [50000000, 0.2], [Infinity, 0.22]];

export const deadlines = {
  person: '3-НДФЛ — до 30 апреля 2027 года, уплата — до 15 июля 2027 года',
  ip_usn: 'декларация по УСН — до 25 апреля 2027 года',
  ip_osn: '3-НДФЛ — до 30 апреля 2027 года',
  company_usn: 'декларация по УСН — до 25 марта 2027 года',
  company_osn: 'декларация по налогу на прибыль — до 25 марта 2027 года',
};

// who: person | ip | company; regime: ndfl | usn6 | usn15 | osn
export function calculateTax({ who, regime, sale, cost, hasDocs = true }) {
  const income = Math.max(0, Number(sale) || 0);
  const expense = hasDocs || who !== 'person' ? Math.max(0, Number(cost) || 0) : 0;
  const gain = income - expense;
  let base, tax, rateNote, deadline;

  if (who === 'person') {
    base = Math.max(0, gain);
    tax = progressive(base, NDFL_CRYPTO);
    rateNote = '13% с дохода до 2,4 млн ₽, 15% — с превышения';
    deadline = deadlines.person;
  } else if (regime === 'usn6') {
    base = income;
    tax = income * 0.06;
    rateNote = '6% со всей выручки от продажи; налог можно уменьшить на страховые взносы';
    deadline = who === 'ip' ? deadlines.ip_usn : deadlines.company_usn;
  } else if (regime === 'usn15') {
    base = Math.max(0, gain);
    const minimum = income * 0.01;
    tax = Math.max(base * 0.15, minimum);
    rateNote = base * 0.15 < minimum ? 'применён минимальный налог 1% от доходов' : '15% с разницы между выручкой и стоимостью проданной валюты';
    deadline = who === 'ip' ? deadlines.ip_usn : deadlines.company_usn;
  } else if (who === 'ip') {
    base = Math.max(0, gain);
    tax = progressive(base, NDFL_GENERAL);
    rateNote = 'прогрессивная шкала НДФЛ 13–22%';
    deadline = deadlines.ip_osn;
  } else {
    base = Math.max(0, gain);
    tax = base * 0.25;
    rateNote = '25% налог на прибыль, отдельная база по ст. 282.3 НК';
    deadline = deadlines.company_osn;
  }

  return {
    income, expense, gain, base: round(base), tax: round(tax),
    effectiveRate: income ? tax / income : 0,
    loss: gain < 0 ? round(-gain) : 0,
    rateNote, deadline,
  };
}
