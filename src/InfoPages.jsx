import { ArrowUpRight } from '@phosphor-icons/react';
import { DocShell } from './DocumentPage.jsx';
import { entity } from './entity.mjs';
import { site, phoneUrl, cbrRegistryUrl } from './site.mjs';

const external = { target: '_blank', rel: 'noopener noreferrer', referrerPolicy: 'no-referrer' };

const verifyChecks = [
  ['Статус в реестре', 'Пока FortLite Capital нет в реестре Банка России, мы не принимаем деньги и цифровую валюту. Предложение провести сделку от нашего имени сейчас — повод остановиться и позвонить нам.'],
  ['Реквизиты стороны договора', `В договоре, счёте и на сайте должна быть одна организация: ${entity.shortName}, ИНН ${entity.inn}, ОГРН ${entity.ogrn}. После внесения в реестр сверьте их с карточкой Банка России.`],
  ['Куда идёт платёж', `Оплата — только безналично, с расчётного счёта вашей компании или ИП на расчётный счёт ${entity.shortName}. Не переводите деньги на карты физических лиц и счета третьих лиц.`],
  ['Официальные каналы', `Наш домен — ${site.domain}, почта — ${site.email}, телефон — ${site.phoneDisplay}, Telegram — @${site.telegram}. Проект договора запросите до оплаты и сверьте сумму и реквизиты с заявкой.`],
];

const legalDocuments = [
  ['disclosure', 'Раскрытие информации', 'Реквизиты, уведомления с датами, порядок обращений и жалоб, контакты Банка России.', 'Открытая информация'],
  ['status', 'Статус подготовки', 'Этап допуска, границы текущей деятельности и ссылка на порядок Банка России.', 'Открытая информация'],
  ['company', 'Реквизиты компании', 'Наименование, ИНН, ОГРН, юридический адрес, офис и официальный домен.', 'По карточке компании'],
  ['privacy', 'Персональные данные', 'Какие данные используются в обращениях, где они находятся и как реализуются права субъекта.', 'Проект к запуску'],
  ['consent', 'Согласие на обработку данных', 'Текст согласия, которое вы даёте при отправке заявки или записи на встречу.', 'Действует для сайта'],
  ['risks', 'Сообщение о рисках', 'Рыночные, технологические, правовые и операционные риски цифровых валют.', 'Открытая информация'],
  ['aml', 'Проверка клиента и ПОД/ФТ', 'Сведения о клиенте, деловой цели, источнике средств и основаниях для приостановки проверки.', 'Проект процедуры'],
  ['terms', 'Правила использования сайта', 'Назначение материалов, границы консультации и порядок подготовки обращения.', 'Действует для сайта'],
  ['cookies', 'Файлы cookie и внешние сервисы', 'Какие технические средства использует сайт и куда ведут внешние ссылки.', 'Действует для сайта'],
];

function Numbered({ items }) {
  return <ol className="info-list">{items.map(([title, text], i) =>
    <li key={title}><span className="info-number">{String(i + 1).padStart(2, '0')}</span><div><h2>{title}</h2><p>{text}</p></div></li>)}</ol>;
}

export function VerifyPage() {
  return <DocShell eyebrow="Безопасность сделки" title="Как проверить нас до перевода денег">
    <p className="legal-intro">Четыре проверки, которые стоит сделать перед любой сделкой с цифровой валютой — с нами или с другой организацией.</p>
    <Numbered items={verifyChecks}/>
    <div className="info-actions">
      <a className="text-button" href={cbrRegistryUrl} {...external}>Реестр Банка России (Excel)<ArrowUpRight size={18}/></a>
      <a className="text-button" href="/documents/disclosure">Раскрытие информации<ArrowUpRight size={18}/></a>
      <a className="text-button" href="/documents">Все документы компании<ArrowUpRight size={18}/></a>
    </div>
  </DocShell>;
}

export function TeamPage() {
  return <DocShell eyebrow="Команда" title="Люди, которые отвечают за сделку">
    <p className="document-state" role="note">Раздел заполняется.</p>
    <p className="legal-intro">Здесь появятся руководитель компании, ответственный за проверку клиентов и ПОД/ФТ и менеджер по работе с корпоративными клиентами — с именами и зоной ответственности.</p>
    <p>Пока вопросы о будущей работе можно обсудить по телефону <a href={phoneUrl}>{site.phoneDisplay}</a> или на встрече в офисе в Уфе: {site.address}.</p>
  </DocShell>;
}

export function DocumentsIndexPage() {
  return <DocShell eyebrow="Раскрытие информации" title="Документы компании">
    <p className="legal-intro">Открытые сведения о {entity.shortName}, правила сайта и проекты процедур, которые будут действовать после внесения компании в реестр Банка России.</p>
    <div className="info-docs">{legalDocuments.map(([slug, title, description, state], i) =>
      <a href={`/documents/${slug}`} key={slug}>
        <span className="info-number">{String(i + 1).padStart(2, '0')}</span>
        <span><small>{state}</small><strong>{title}</strong><span>{description}</span></span>
        <ArrowUpRight size={20}/>
      </a>)}</div>
  </DocShell>;
}
