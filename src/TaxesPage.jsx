import { useMemo, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { DocShell } from './DocumentPage.jsx';
import { calculateTax, regimes } from './tax.mjs';

const rub = n => `${Math.round(n).toLocaleString('ru-RU')} ₽`;
const num = raw => Number(String(raw).replace(/\s/g, '').replace(',', '.')) || 0;
const who = [['person', 'Физическое лицо'], ['ip', 'ИП'], ['company', 'ООО']];

const rates = [
  ['Физическое лицо', 'НДФЛ', 'Выручка минус документально подтверждённые расходы на покупку', '13% до 2,4 млн ₽, 15% сверх', '3-НДФЛ до 30 апреля, уплата до 15 июля следующего года'],
  ['ИП и ООО', 'УСН «доходы»', 'Вся выручка от продажи', '6%', 'ИП — до 25 апреля, ООО — до 25 марта'],
  ['ИП и ООО', 'УСН «доходы минус расходы»', 'Выручка минус стоимость проданного объёма', '15%, не меньше 1% от доходов', 'ИП — до 25 апреля, ООО — до 25 марта'],
  ['ИП', 'Общая система', 'Доходы минус профессиональные вычеты', '13–22% по шкале НДФЛ', '3-НДФЛ до 30 апреля'],
  ['ООО', 'Общая система', 'Отдельная база по ст. 282.3 НК, цена в коридоре ±20% к рыночной котировке', '25% налог на прибыль', 'Декларация до 25 марта'],
];

const examples = [
  ['Физлицо, документы о покупке есть', '(1 100 000 − 1 000 000) × 13%', 13000],
  ['Физлицо, документов о покупке нет', '1 100 000 × 13%', 143000],
  ['ИП или ООО, УСН 6%', '1 100 000 × 6%, до уменьшения на взносы', 66000],
  ['ИП или ООО, УСН 15%', '100 000 × 15%; минимальный налог 11 000', 15000],
  ['ООО, общая система', '100 000 × 25%', 25000],
];

const faq = [
  ['Нужно ли платить налог при покупке цифровой валюты?', 'Нет. Налог возникает, когда вы продаёте цифровую валюту или иначе получаете доход от неё. Сама покупка налогом не облагается.'],
  ['Какие документы подтверждают расходы на покупку?', 'Договор купли-продажи, заявка с курсом, акт приёма-передачи и платёжный документ или выписка по счёту. Без них физическое лицо платит налог со всей суммы продажи — разница видна в примерах выше.'],
  ['Удерживает ли FortLite Capital налог за клиента?', 'Нет. Сейчас организации, осуществляющие обмен цифровых валют, не являются налоговыми агентами. Доход декларирует сам клиент, а мы выдаём документы, которые для этого нужны.'],
  ['Облагается ли продажа цифровой валюты НДС?', 'Нет. С 2025 года реализация цифровой валюты не признаётся объектом НДС (подпункт 27 пункта 2 статьи 146 НК РФ).'],
  ['Может ли ИП на УСН покупать и продавать цифровую валюту?', 'Да, операции купли-продажи на УСН возможны. Ограничение касается майнинга: заниматься им на упрощённой системе нельзя.'],
  ['Как физическому лицу задекларировать доход?', 'Подать декларацию 3-НДФЛ через личный кабинет налогоплательщика на сайте ФНС до 30 апреля следующего года и уплатить налог до 15 июля.'],
];

function Calculator() {
  const [w, setW] = useState('person');
  const [regime, setRegime] = useState('ndfl');
  const [sale, setSale] = useState('1 100 000');
  const [cost, setCost] = useState('1 000 000');
  const [hasDocs, setHasDocs] = useState(true);
  const result = useMemo(() => calculateTax({ who: w, regime, sale: num(sale), cost: num(cost), hasDocs }), [w, regime, sale, cost, hasDocs]);
  function pickWho(next) { setW(next); setRegime(regimes[next][0][0]); }
  return <div className="tax-calc">
    <div className="tax-inputs">
      <fieldset className="rq-toggle"><legend>Кто продаёт</legend>
        {who.map(([v, l]) => <label key={v} className={w === v ? 'is-active' : ''}><input type="radio" name="tax-who" checked={w === v} onChange={() => pickWho(v)}/>{l}</label>)}
      </fieldset>
      {w !== 'person' && <label className="rq-field" htmlFor="tax-regime"><span>Налоговый режим</span><select id="tax-regime" value={regime} onChange={e => setRegime(e.target.value)}>{regimes[w].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
      <label className="rq-field" htmlFor="tax-sale"><span>Получено от продажи, ₽</span><input id="tax-sale" inputMode="decimal" value={sale} onChange={e => setSale(e.target.value)} maxLength={16}/></label>
      <label className="rq-field" htmlFor="tax-cost"><span>Потрачено на покупку проданного объёма, ₽</span><input id="tax-cost" inputMode="decimal" value={cost} onChange={e => setCost(e.target.value)} maxLength={16}/></label>
      {w === 'person' && <label className="rq-consent"><input type="checkbox" checked={hasDocs} onChange={e => setHasDocs(e.target.checked)}/><span>Есть документы о покупке: договор, акт, выписка</span></label>}
    </div>
    <div className="tax-result" aria-live="polite">
      <p className="registry-kicker">Справочный расчёт</p>
      <p className="tax-amount">{rub(result.tax)}</p>
      <dl>
        <div><dt>Налоговая база</dt><dd>{rub(result.base)}</dd></div>
        <div><dt>Ставка</dt><dd>{result.rateNote}</dd></div>
        <div><dt>Доля налога в выручке</dt><dd>{(result.effectiveRate * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%</dd></div>
        {result.loss > 0 && <div><dt>Убыток</dt><dd>{rub(result.loss)}</dd></div>}
        <div><dt>Отчётность за 2026 год</dt><dd>{result.deadline}</dd></div>
      </dl>
      <p className="registry-note">Расчёт справочный и не является налоговой консультацией. Не учитывает другие доходы, взносы и вычеты. Данные не отправляются — расчёт идёт в вашем браузере.</p>
    </div>
  </div>;
}

export function TaxesPage() {
  return <DocShell eyebrow="Справочник" title="Налоги на цифровую валюту">
    <p className="legal-intro">С 2025 года цифровая валюта для целей налогообложения — имущество. Налог платят с дохода от продажи, а размер зависит от того, кто продаёт и в каком налоговом режиме. Ставки и сроки — по состоянию на декабрь 2026 года.</p>
    <section id="calculator"><h2>Калькулятор налога</h2><Calculator/></section>
    <section id="rates"><h2>Ставки</h2>
      <div className="doc-table-wrap"><table className="doc-table">
        <thead><tr><th>Кто</th><th>Режим</th><th>База</th><th>Ставка</th><th>Сроки за год</th></tr></thead>
        <tbody>{rates.map(row => <tr key={row[0] + row[1]}>{row.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
      </table></div>
      <p>Майнинг облагается по отдельным правилам и в калькуляторе не учитывается.</p>
    </section>
    <section id="examples"><h2>Примеры расчёта</h2>
      <p>Условие для всех примеров: цифровая валюта куплена за 1 000 000 ₽ и продана за 1 100 000 ₽.</p>
      <div className="doc-table-wrap"><table className="doc-table">
        <thead><tr><th>Кто</th><th>Расчёт</th><th>Налог</th></tr></thead>
        <tbody>{examples.map(([a, b, c]) => <tr key={a}><td>{a}</td><td>{b}</td><td className="num">{rub(c)}</td></tr>)}</tbody>
      </table></div>
      <p>Крупная прибыль физического лица, 3 000 000 ₽: 2 400 000 × 13% + 600 000 × 15% = 402 000 ₽.</p>
      <p>Главный вывод: документы о покупке снижают налог в разы. Сделка по договору с актом и платёжными документами — лучшая защита при декларировании.</p>
    </section>
    <section id="faq"><h2>Частые вопросы</h2>
      <div className="tax-faq">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    </section>
    <a className="text-button doc-external" href="https://www.nalog.gov.ru/" target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Сайт ФНС России<ArrowUpRight size={18}/></a>
  </DocShell>;
}
