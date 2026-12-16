import { useMemo, useState } from 'react';
import { ArrowUpRight, Warning } from '@phosphor-icons/react';
import { DocShell } from './DocumentPage.jsx';
import { calculateDeal, commissionTiers, freeServices, minimums, networkFees, tariffEdition } from './tariffs.mjs';

const rub = n => `${n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
const num = raw => Number(String(raw).replace(/\s/g, '').replace(',', '.')) || 0;
const pct = r => `${(r * 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}%`;
const qty = (n, asset) => `${n.toLocaleString('ru-RU', { maximumFractionDigits: asset === 'USDT' ? 2 : 6 })} ${asset}`;
const clients = [['person', 'Физическое лицо'], ['ip', 'ИП'], ['company', 'ООО']];

function DealCalculator() {
  const [direction, setDirection] = useState('buy');
  const [clientType, setClientType] = useState('company');
  const [mode, setMode] = useState('rub');
  const [amount, setAmount] = useState('1 000 000');
  const [quantity, setQuantity] = useState('10 000');
  const [rate, setRate] = useState('97,40');
  const [network, setNetwork] = useState('USDT / TRC-20');
  const r = useMemo(() => calculateDeal({ direction, mode, amount: num(amount), quantity: num(quantity), rate: num(rate), network, clientType }), [direction, mode, amount, quantity, rate, network, clientType]);
  const buying = direction === 'buy';
  return <div className="tax-calc deal-calc">
    <div className="tax-inputs">
      <fieldset className="rq-toggle"><legend>Направление</legend>
        {[['buy', 'Покупаю цифровую валюту'], ['sell', 'Продаю цифровую валюту']].map(([v, l]) => <label key={v} className={direction === v ? 'is-active' : ''}><input type="radio" name="dc-dir" checked={direction === v} onChange={() => setDirection(v)}/>{l}</label>)}
      </fieldset>
      <fieldset className="rq-toggle"><legend>Кто</legend>
        {clients.map(([v, l]) => <label key={v} className={clientType === v ? 'is-active' : ''}><input type="radio" name="dc-who" checked={clientType === v} onChange={() => setClientType(v)}/>{l}</label>)}
      </fieldset>
      <label className="rq-field" htmlFor="dc-net"><span>Актив и сеть</span><select id="dc-net" value={network} onChange={e => setNetwork(e.target.value)}>{Object.keys(networkFees).map(k => <option key={k}>{k}</option>)}</select></label>
      <fieldset className="rq-toggle"><legend>Что известно</legend>
        {[['rub', 'Сумма в рублях'], ['asset', `Количество ${r.asset}`]].map(([v, l]) => <label key={v} className={mode === v ? 'is-active' : ''}><input type="radio" name="dc-mode" checked={mode === v} onChange={() => setMode(v)}/>{l}</label>)}
      </fieldset>
      <div className="tax-pair">
        {mode === 'rub'
          ? <label className="rq-field" htmlFor="dc-amount"><span>Сумма сделки, ₽</span><input id="dc-amount" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} maxLength={16}/></label>
          : <label className="rq-field" htmlFor="dc-qty"><span>Количество {r.asset}</span><input id="dc-qty" inputMode="decimal" value={quantity} onChange={e => setQuantity(e.target.value)} maxLength={16}/></label>}
        <label className="rq-field" htmlFor="dc-rate"><span>Курс, ₽ за 1 {r.asset}</span><input id="dc-rate" inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)} maxLength={12}/><small>Индикативный. Реальный курс фиксируется в заявке на 30 секунд.</small></label>
      </div>
      {r.belowMinimum && <p className="rq-warning"><Warning size={18}/><span>Меньше минимальной суммы сделки для этого типа клиента: {rub(r.minimum)}.</span></p>}
    </div>
    <div className="tax-result" aria-live="polite">
      <p className="registry-kicker">{buying ? 'К оплате с вашего счёта' : 'Получите на счёт'}</p>
      <p className="tax-amount">{buying ? rub(r.pay) : rub(r.receive)}</p>
      <dl>
        <div><dt>{buying ? 'Получите на кошелёк' : 'Отправите с кошелька'}</dt><dd>{qty(buying ? r.receive : r.pay, r.asset)}</dd></div>
        <div><dt>Сумма по курсу</dt><dd>{rub(r.base)}</dd></div>
        <div><dt>Вознаграждение {pct(r.tier.rate)}</dt><dd>{rub(r.commission)}{r.tier.individual && <small> · по согласованию</small>}</dd></div>
        <div><dt>Комиссия сети</dt><dd>{qty(r.networkFee, r.asset)}{buying ? ', удерживается из перевода' : ', платите при отправке'}</dd></div>
        <div><dt>Итоговый курс</dt><dd>{r.effectiveRate ? `${r.effectiveRate.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} ₽ за 1 ${r.asset}` : '—'}</dd></div>
      </dl>
      <p className="registry-note">Расчёт справочный по проекту тарифов. Итоговая сумма конкретной сделки фиксируется в заявке до оплаты и после подтверждения не меняется. Данные никуда не отправляются.</p>
    </div>
  </div>;
}

export function TariffsPage() {
  return <DocShell eyebrow="Тарифы" title="Сколько стоит сделка">
    <p className="document-edition">{tariffEdition.label}</p>
    {tariffEdition.draft && <p className="document-state" role="note">{tariffEdition.note}</p>}
    <p className="legal-intro">Одно вознаграждение в процентах от суммы сделки, ставка зависит от объёма. Курс фиксируется в заявке, комиссия сети указана отдельно, скрытых надбавок нет: итоговая сумма видна до подтверждения.</p>
    <section id="calculator"><h2>Калькулятор сделки</h2><DealCalculator/></section>
    <section id="commission"><h2>Вознаграждение компании</h2>
      <div className="doc-table-wrap"><table className="doc-table">
        <thead><tr><th>Сумма одной сделки</th><th>Ставка</th><th>Пример: сделка на границе диапазона</th></tr></thead>
        <tbody>{commissionTiers.map(t => <tr key={t.label}><td>{t.label}</td><td className="num">{pct(t.rate)}{t.individual ? ' и ниже' : ''}</td><td>{t.upTo === Infinity ? 'Согласовывается с менеджером до фиксации курса' : `${rub(t.upTo)} × ${pct(t.rate)} = ${rub(t.upTo * t.rate)}`}</td></tr>)}</tbody>
      </table></div>
      <p>Ставка применяется ко всей сумме сделки, а не по частям. Покупатель платит сумму по курсу плюс вознаграждение; продавец получает сумму по курсу минус вознаграждение. НДС не начисляется: реализация цифровой валюты не является объектом НДС.</p>
    </section>
    <section id="minimums"><h2>Минимальная сумма сделки</h2>
      <div className="doc-table-wrap"><table className="doc-table">
        <thead><tr><th>Клиент</th><th>Минимум</th><th>Ограничение закона</th></tr></thead>
        <tbody>
          <tr><td>Физическое лицо</td><td className="num">{rub(minimums.person)}</td><td>Без статуса квалифицированного инвестора — покупки до 300 000 ₽ в год</td></tr>
          <tr><td>Индивидуальный предприниматель</td><td className="num">{rub(minimums.ip)}</td><td>Нет</td></tr>
          <tr><td>Юридическое лицо</td><td className="num">{rub(minimums.company)}</td><td>Нет</td></tr>
        </tbody>
      </table></div>
    </section>
    <section id="network"><h2>Комиссия сети</h2>
      <div className="doc-table-wrap"><table className="doc-table">
        <thead><tr><th>Актив и сеть</th><th>Комиссия</th><th>Кто платит</th></tr></thead>
        <tbody>{Object.entries(networkFees).map(([k, v]) => <tr key={k}><td>{k}</td><td className="num">{qty(v.fee, v.asset)}</td><td>При покупке удерживается из перевода клиенту, при продаже клиент платит при отправке</td></tr>)}</tbody>
      </table></div>
      <p>Комиссия сети не является доходом компании и меняется вместе с загрузкой сети; актуальное значение показывается в заявке перед подтверждением.</p>
    </section>
    <section id="free"><h2>Без оплаты</h2>
      <ol className="info-steps">{freeServices.map(s => <li key={s}>{s}</li>)}</ol>
    </section>
    <section id="changes"><h2>Как меняются тарифы</h2>
      <p>Новая редакция публикуется на этой странице с датой приказа не позднее чем за 5 рабочих дней до вступления в силу. К сделкам, подтверждённым до этой даты, применяются прежние тарифы. Архив редакций будет храниться здесь же.</p>
    </section>
    <a className="text-button doc-external" href="/documents/rules">Правила совершения сделок<ArrowUpRight size={18}/></a>
  </DocShell>;
}
