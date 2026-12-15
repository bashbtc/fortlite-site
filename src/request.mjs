// Логика формы заявки: справочники, проверка ИНН и полей по шагам.

export const clientTypes = [
  ['person', 'Физическое лицо'],
  ['ip', 'Индивидуальный предприниматель'],
  ['company', 'Юридическое лицо'],
];

export const assets = ['USDT', 'BTC', 'ETH'];
export const networks = ['TRC-20', 'ERC-20', 'BEP-20', 'Bitcoin', 'Ethereum', 'Уточнить с менеджером'];
export const purposes = {
  person: ['Личные инвестиции', 'Иное'],
  ip: ['Инвестиции', 'Расчёты по внешнеэкономическому контракту', 'Управление ликвидностью', 'Иное'],
  company: ['Инвестиции', 'Расчёты по внешнеэкономическому контракту', 'Управление ликвидностью', 'Иное'],
};
export const NONQUAL_LIMIT = 300000;
export const MIN_AMOUNT = 50000;

// Документы, которые понадобятся до сделки (концепт от 13.12.2026)
export const requiredDocuments = {
  person: [
    'Паспорт: разворот с фото и страница с регистрацией',
    'ИНН и СНИЛС, если есть',
    'Адрес кошелька для получения цифровой валюты — при покупке',
    'Документы об источнике средств — по запросу',
    'Документы о статусе квалифицированного инвестора — для покупки свыше 300 000 ₽ в год',
  ],
  ip: [
    'Паспорт предпринимателя',
    'Карточка предприятия: реквизиты и расчётный счёт',
    'Выписка из ЕГРИП — можем получить сами',
    'Доверенность, если подписывает представитель',
    'Внешнеторговый контракт или инвойс — если цель связана с ВЭД',
    'Адрес кошелька — при покупке; документы об источнике средств — по запросу',
  ],
  company: [
    'Карточка предприятия: реквизиты и расчётный счёт',
    'Устав в действующей редакции',
    'Решение или приказ о назначении руководителя',
    'Паспорт руководителя и представителя; доверенность представителя',
    'Сведения о бенефициарных владельцах — по форме в анкете',
    'Выписка из ЕГРЮЛ — можем получить сами',
    'Внешнеторговый контракт или инвойс — если цель связана с ВЭД',
    'Бухгалтерская отчётность и документы об источнике средств — по запросу',
  ],
};

export const signingDocuments = {
  person: ['Анкета клиента', 'Согласие на обработку персональных данных', 'Результат тестирования — при покупке', 'Уведомление о рисках', 'Договор купли-продажи цифровой валюты', 'Заявка на сделку с фиксацией курса', 'Акт приёма-передачи с TxID'],
  business: ['Анкета клиента — организации или ИП', 'Согласие представителя на обработку персональных данных', 'Уведомление о рисках', 'Рамочный договор купли-продажи цифровой валюты', 'Заявка на каждую сделку с фиксацией курса', 'Счёт на оплату', 'Акт приёма-передачи с TxID', 'Акт сверки — по запросу'],
};

export function validInn(raw) {
  const inn = String(raw).replace(/\D/g, '');
  const d = [...inn].map(Number);
  const check = (weights, len) => weights.reduce((s, w, i) => s + w * d[i], 0) % 11 % 10 === d[len];
  if (inn.length === 10) return check([2, 4, 10, 3, 5, 9, 4, 6, 8], 9);
  if (inn.length === 12) return check([7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 10) && check([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 11);
  return false;
}

export function validPhone(raw) {
  const value = String(raw).trim();
  if (!/^\+?[\d()\s-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

// Телефон в формате +7 900 000-00-00; 8 в начале заменяется на +7
export function formatPhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (!d) return '+7 ';
  if (d[0] === '8' || d[0] === '7') d = d.slice(1);
  d = d.slice(0, 10);
  const parts = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
  return '+7 ' + parts.map((p, i) => (i === 0 ? p : (i === 1 ? ' ' : '-') + p)).join('');
}

export const validTelegram = raw => /^@?[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(String(raw).trim());

// Адрес кошелька: базовая проверка формата по сети, без привязки к конкретному активу
export function validWallet(raw, network) {
  const v = String(raw).trim();
  if (!v) return false;
  if (/^TRC/.test(network)) return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(v);
  if (/^(ERC|BEP)|Ethereum/.test(network)) return /^0x[0-9a-fA-F]{40}$/.test(v);
  if (/^Bitcoin/.test(network)) return /^(bc1[0-9a-z]{25,62}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(v);
  return v.length >= 20 && v.length <= 120 && !/\s/.test(v);
}

export const validEmail = raw => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(raw).trim());

export function parseRubles(raw) {
  const value = String(raw).trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export const emptyRequest = {
  clientType: '', direction: 'buy', asset: 'USDT', network: 'TRC-20', amount: '', frequency: 'Разовая сделка',
  purpose: '', name: '', company: '', inn: '', position: '', phone: '+7 ', email: '', qualified: 'Нет',
  contactWay: 'Телефон', telegram: '', wallet: '', comment: '', consent: false, website: '',
};

// Ошибка первого неверного поля на шаге 2 или null
export function validateDeal(r) {
  const amount = parseRubles(r.amount);
  if (amount === null) return { field: 'amount', message: 'Укажите сумму в рублях, например 500 000.' };
  if (amount < MIN_AMOUNT) return { field: 'amount', message: 'Минимальная сумма заявки — 50 000 ₽.' };
  if (r.clientType === 'company' && !r.company.trim()) return { field: 'company', message: 'Укажите наименование организации.' };
  if (r.clientType !== 'person' && !validInn(r.inn)) return { field: 'inn', message: r.clientType === 'company' ? 'Проверьте ИНН организации: 10 цифр.' : 'Проверьте ИНН предпринимателя: 12 цифр.' };
  if (r.clientType !== 'person' && r.inn.replace(/\D/g, '').length !== (r.clientType === 'company' ? 10 : 12)) return { field: 'inn', message: 'Проверьте количество цифр ИНН.' };
  if (!r.name.trim()) return { field: 'name', message: r.clientType === 'company' ? 'Укажите ФИО контактного лица.' : 'Укажите ФИО.' };
  if (!validPhone(r.phone)) return { field: 'phone', message: 'Укажите телефон, например +7 900 000-00-00.' };
  if (!validEmail(r.email)) return { field: 'email', message: 'Укажите корректный e-mail.' };
  if (r.contactWay === 'Telegram' && !validTelegram(r.telegram)) return { field: 'telegram', message: 'Укажите Telegram в формате @username.' };
  if (r.wallet.trim() && !validWallet(r.wallet, r.network)) return { field: 'wallet', message: 'Адрес не похож на адрес в выбранной сети. Проверьте адрес и сеть.' };
  if (!r.purpose) return { field: 'purpose', message: 'Выберите цель операции.' };
  if (!r.consent) return { field: 'consent', message: 'Подтвердите согласие на обработку персональных данных.' };
  return null;
}

// Покупка физлицом свыше лимита без статуса квалифицированного инвестора
export function overNonQualLimit(r) {
  const amount = parseRubles(r.amount);
  return r.clientType === 'person' && r.direction === 'buy' && r.qualified !== 'Да' && amount !== null && amount > NONQUAL_LIMIT;
}
