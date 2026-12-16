// Тарифы и калькулятор сделки. ПРОЕКТ: цифры черновые, утверждаются приказом перед запуском.
// Меняются только здесь — страница /tariffs и калькулятор читают этот файл.

export const tariffEdition = {
  draft: true,
  label: 'Проект тарифов от 16 декабря 2026 года',
  note: 'Тарифы утверждаются приказом генерального директора и публикуются не позднее чем за 5 рабочих дней до вступления в силу. До внесения компании в реестр Банка России цифры носят ориентировочный характер и не являются офертой.',
};

// Вознаграждение компании в процентах от суммы сделки в рублях, по объёму одной сделки.
export const commissionTiers = [
  { upTo: 1_000_000, rate: 0.02, label: 'до 1 млн ₽' },
  { upTo: 5_000_000, rate: 0.015, label: '1–5 млн ₽' },
  { upTo: 20_000_000, rate: 0.01, label: '5–20 млн ₽' },
  { upTo: Infinity, rate: 0.007, label: 'от 20 млн ₽', individual: true },
];

// Минимальная сумма одной сделки по типу клиента, ₽.
export const minimums = { person: 50_000, ip: 300_000, company: 300_000 };

// Комиссия сети при переводе на кошелёк клиента, в единицах актива. Оплачивается покупателем.
export const networkFees = {
  'USDT / TRC-20': { asset: 'USDT', fee: 1 },
  'USDT / ERC-20': { asset: 'USDT', fee: 3 },
  'BTC / Bitcoin': { asset: 'BTC', fee: 0.0002 },
  'ETH / Ethereum': { asset: 'ETH', fee: 0.001 },
};

// Что бесплатно.
export const freeServices = [
  'Открытие кабинета, идентификация и тестирование',
  'Признание квалифицированным инвестором по документам',
  'Выписки по сделкам, акты и справка о расходах для декларации',
  'Пояснительное письмо для банка по запросу о переводе',
];

export function tierFor(amountRub) {
  return commissionTiers.find(t => amountRub <= t.upTo) || commissionTiers[commissionTiers.length - 1];
}

// Расчёт сделки. direction: 'buy' — клиент покупает цифровую валюту за рубли, 'sell' — продаёт.
// mode: 'rub' — задана сумма в рублях, 'asset' — задано количество актива.
// rate — индикативный курс ₽ за единицу актива. Возвращает суммы с округлением до копеек и до 1e-6 актива.
export function calculateDeal({ direction = 'buy', mode = 'rub', amount = 0, quantity = 0, rate = 0, network = 'USDT / TRC-20', clientType = 'company' }) {
  const net = networkFees[network] || networkFees['USDT / TRC-20'];
  if (!(rate > 0)) return empty(net.asset);
  let base = mode === 'rub' ? Number(amount) : Number(quantity) * rate;
  if (!(base > 0)) return empty(net.asset);
  const tier = tierFor(base);
  const commission = round2(base * tier.rate);
  const minimum = minimums[clientType] ?? minimums.company;
  if (direction === 'buy') {
    // Покупка: клиент платит базу + вознаграждение; получает количество актива за базу минус комиссия сети.
    const gross = mode === 'rub' ? base / rate : Number(quantity);
    const received = Math.max(0, round6(gross - net.fee));
    return {
      asset: net.asset, tier, rate, minimum, belowMinimum: base < minimum,
      base: round2(base), commission, networkFee: net.fee,
      pay: round2(base + commission), receive: received,
      effectiveRate: received > 0 ? round2((base + commission) / received) : 0,
    };
  }
  // Продажа: клиент отдаёт количество актива, получает рубли минус вознаграждение. Комиссию сети платит клиент при отправке.
  const qty = mode === 'rub' ? base / rate : Number(quantity);
  return {
    asset: net.asset, tier, rate, minimum, belowMinimum: base < minimum,
    base: round2(base), commission, networkFee: net.fee,
    pay: round6(qty), receive: round2(base - commission),
    effectiveRate: qty > 0 ? round2((base - commission) / qty) : 0,
  };
}

function empty(asset) {
  return { asset, tier: commissionTiers[0], rate: 0, minimum: 0, belowMinimum: false, base: 0, commission: 0, networkFee: 0, pay: 0, receive: 0, effectiveRate: 0 };
}
const round2 = n => Math.round(n * 100) / 100;
const round6 = n => Math.round(n * 1e6) / 1e6;
