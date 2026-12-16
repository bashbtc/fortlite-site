export const site = Object.freeze({
  name: 'FortLite Capital',
  domain: 'fortlitecapital.ru',
  origin: 'https://fortlitecapital.ru',
  phone: '+79373090632',
  phoneDisplay: '+7 937 309-06-32',
  telegram: 'Bashbtc',
  email: 'info@fortlitecapital.ru',
  address: 'Уфа, ул. Бакалинская, 33/2, офис 5',
  launchMode: 'pre-admission',
});

// Запись в реестре ОООЦВ Банка России. В день внесения: entered: true, date 'ГГГГ-ММ-ДД',
// notice — номер уведомления ЦБ, number — номер записи, cardUrl — карточка на cbr.ru, extractUrl — PDF выписки.
export const registry = Object.freeze({
  entered: false,
  date: null,
  notice: null,
  number: null,
  cardUrl: null,
  extractUrl: null,
});

export const phoneUrl = `tel:${site.phone}`;
export const telegramUrl = `https://t.me/${site.telegram}`;
export const mapUrl = `https://yandex.ru/maps/?text=${encodeURIComponent(site.address)}`;
export const telegramDraftUrl = text => `${telegramUrl}?text=${encodeURIComponent(text)}`;

export const cbrAdmissionUrl = "https://www.cbr.ru/admissionfinmarket/navigator/ooocv/";
export const cbrRegistryUrl = "https://www.cbr.ru/vfs/finmarkets/files/supervision/list_ooocv.xlsx";
export const cbrReceptionUrl = "https://www.cbr.ru/reception/";
