import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FileArrowUp, LockSimple, Warning } from '@phosphor-icons/react';
import { assets, clientTypes, emptyRequest, formatPhone, networks, overNonQualLimit, purposes, requiredDocuments, signingDocuments, validateDeal, MIN_AMOUNT } from './request.mjs';
import { site, phoneUrl } from './site.mjs';

const ENDPOINT = '/api/request.php';
const steps = ['Кто вы', 'Сделка и контакты', 'Документы и отправка'];

function Field({ id, label, error, hint, children }) {
  return <label className={error ? 'rq-field has-error' : 'rq-field'} htmlFor={id}>
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
    {error && <small className="rq-error" id={`${id}-error`} role="alert">{error}</small>}
  </label>;
}

export function RequestForm() {
  const [step, setStep] = useState(0);
  const [r, setR] = useState(emptyRequest);
  const [issue, setIssue] = useState(null);
  const [state, setState] = useState({ status: 'idle' });
  const top = useRef(null);
  const set = key => e => { let value = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (key === 'phone') value = formatPhone(value); setR(prev => ({ ...prev, [key]: value })); if (issue?.field === key) setIssue(null); };
  const go = n => { setStep(n); setIssue(null); top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const err = key => issue?.field === key ? issue.message : '';
  const aria = key => issue?.field === key ? { 'aria-invalid': true, 'aria-describedby': `rq-${key}-error` } : {};
  const isPerson = r.clientType === 'person';

  function chooseType(type) {
    setR(prev => ({ ...prev, clientType: type, purpose: '', inn: type === prev.clientType ? prev.inn : '' }));
    go(1);
  }

  function toDocuments(e) {
    e.preventDefault();
    const problem = validateDeal(r);
    if (problem) { setIssue(problem); document.getElementById(`rq-${problem.field}`)?.focus(); return; }
    go(2);
  }

  async function send() {
    setState({ status: 'sending' });
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось отправить заявку.');
      setState({ status: 'sent', id: data.id });
    } catch (e) {
      setState({ status: 'error', message: e.message });
    }
  }

  if (state.status === 'sent') return <div className="rq-card rq-done" ref={top} role="status">
    <Check size={40} weight="light"/>
    <h3>Заявка {state.id} отправлена</h3>
    <p>Менеджер свяжется с вами в рабочее время. Мы пришлём список документов и расскажем о порядке работы после допуска Банка России.</p>
    <p className="small-note">До включения FortLite Capital в реестр организаций, осуществляющих обмен цифровых валют, сделки не проводятся, деньги и цифровая валюта не принимаются.</p>
    <button type="button" className="text-button" onClick={() => { setR(emptyRequest); setState({ status: 'idle' }); go(0); }}>Новая заявка</button>
  </div>;

  return <div className="rq-card" ref={top}>
    <ol className="rq-steps" aria-label="Шаги заявки">
      {steps.map((title, i) => <li key={title} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}><span>{String(i + 1).padStart(2, '0')}</span>{title}</li>)}
    </ol>

    {step === 0 && <div className="rq-types" role="group" aria-label="Тип клиента">
      {clientTypes.map(([key, label]) => <button type="button" key={key} className={r.clientType === key ? 'rq-type is-active' : 'rq-type'} onClick={() => chooseType(key)}>
        <strong>{label}</strong>
        <span>{key === 'person' ? 'Покупка или продажа для личных целей' : key === 'ip' ? 'Безналичный расчёт с расчётного счёта ИП' : 'ООО, АО и другие организации, расчёт со счёта компании'}</span>
        <ArrowRight size={20}/>
      </button>)}
    </div>}

    {step === 1 && <form className="rq-form" onSubmit={toDocuments} noValidate>
      <fieldset className="rq-toggle"><legend>Направление сделки</legend>
        {[['buy', 'Купить цифровую валюту'], ['sell', 'Продать цифровую валюту']].map(([v, l]) => <label key={v} className={r.direction === v ? 'is-active' : ''}><input type="radio" name="direction" value={v} checked={r.direction === v} onChange={set('direction')}/>{l}</label>)}
      </fieldset>
      <div className="rq-grid">
        <Field id="rq-asset" label="Цифровая валюта"><select id="rq-asset" value={r.asset} onChange={set('asset')}>{assets.map(a => <option key={a}>{a}</option>)}</select></Field>
        <Field id="rq-network" label="Сеть перевода" hint="Если не знаете — уточним"><select id="rq-network" value={r.network} onChange={set('network')}>{networks.map(n => <option key={n}>{n}</option>)}</select></Field>
        <Field id="rq-amount" label="Сумма, ₽ *" error={err('amount')} hint={`От ${MIN_AMOUNT.toLocaleString('ru-RU')} ₽`}><input id="rq-amount" inputMode="decimal" value={r.amount} onChange={set('amount')} placeholder="500 000" maxLength={16} {...aria('amount')}/></Field>
        <Field id="rq-frequency" label="Периодичность"><select id="rq-frequency" value={r.frequency} onChange={set('frequency')}><option>Разовая сделка</option><option>Регулярные сделки</option></select></Field>
        <Field id="rq-purpose" label="Цель операции *" error={err('purpose')}><select id="rq-purpose" value={r.purpose} onChange={set('purpose')} {...aria('purpose')}><option value="">Выберите</option>{(purposes[r.clientType] || []).map(p => <option key={p}>{p}</option>)}</select></Field>
        {isPerson && r.direction === 'buy' && <Field id="rq-qualified" label="Вы квалифицированный инвестор?"><select id="rq-qualified" value={r.qualified} onChange={set('qualified')}><option>Нет</option><option>Да</option><option>Не знаю</option></select></Field>}
      </div>
      {overNonQualLimit(r) && <p className="rq-warning" role="note"><Warning size={20}/>Без статуса квалифицированного инвестора у одного посредника можно купить цифровой валюты не больше чем на 300 000 ₽ в год. <a href="/investor#status">Как получить статус</a></p>}

      <div className="rq-grid">
        {r.clientType === 'company' && <Field id="rq-company" label="Наименование организации *" error={err('company')}><input id="rq-company" value={r.company} onChange={set('company')} maxLength={200} autoComplete="organization" placeholder="ООО «Пример»" {...aria('company')}/></Field>}
        {!isPerson && <Field id="rq-inn" label={r.clientType === 'company' ? 'ИНН организации *' : 'ИНН предпринимателя *'} error={err('inn')}><input id="rq-inn" inputMode="numeric" value={r.inn} onChange={set('inn')} maxLength={12} placeholder={r.clientType === 'company' ? '10 цифр' : '12 цифр'} {...aria('inn')}/></Field>}
        <Field id="rq-name" label={r.clientType === 'company' ? 'ФИО контактного лица *' : 'ФИО *'} error={err('name')}><input id="rq-name" value={r.name} onChange={set('name')} maxLength={120} autoComplete="name" {...aria('name')}/></Field>
        {r.clientType === 'company' && <Field id="rq-position" label="Должность"><input id="rq-position" value={r.position} onChange={set('position')} maxLength={120} autoComplete="organization-title"/></Field>}
        <Field id="rq-phone" label="Телефон *" error={err('phone')}><input id="rq-phone" type="tel" value={r.phone} onChange={set('phone')} maxLength={16} autoComplete="tel" placeholder="+7 900 000-00-00" {...aria('phone')}/></Field>
        <Field id="rq-email" label="E-mail *" error={err('email')}><input id="rq-email" type="email" value={r.email} onChange={set('email')} maxLength={120} autoComplete="email" {...aria('email')}/></Field>
        <Field id="rq-contactWay" label="Как удобнее связаться"><select id="rq-contactWay" value={r.contactWay} onChange={set('contactWay')}><option>Телефон</option><option>E-mail</option><option>Telegram</option></select></Field>
        {r.contactWay === 'Telegram' && <Field id="rq-telegram" label="Аккаунт Telegram *" error={err('telegram')}><input id="rq-telegram" value={r.telegram} onChange={set('telegram')} maxLength={33} placeholder="@username" autoComplete="off" {...aria('telegram')}/></Field>}
      </div>
      <Field id="rq-wallet" label={r.direction === 'buy' ? 'Адрес кошелька для получения' : 'Адрес кошелька, с которого отправите'} error={err('wallet')} hint={`Сеть ${r.network}. Можно указать позже — перед сделкой адрес сверим отдельно`}><input id="rq-wallet" value={r.wallet} onChange={set('wallet')} maxLength={120} autoComplete="off" spellCheck={false} placeholder={/^TRC/.test(r.network) ? 'T…' : /^(ERC|BEP)|Ethereum/.test(r.network) ? '0x…' : 'Адрес кошелька'} {...aria('wallet')}/></Field>
      <Field id="rq-comment" label="Комментарий"><textarea id="rq-comment" value={r.comment} onChange={set('comment')} maxLength={1000} rows={3} placeholder="Сроки, удобное время для звонка, вопросы"/></Field>
      <input className="rq-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={r.website} onChange={set('website')}/>
      <label className={err('consent') ? 'rq-consent has-error' : 'rq-consent'}><input id="rq-consent" type="checkbox" checked={r.consent} onChange={set('consent')} {...aria('consent')}/><span>Согласен на обработку персональных данных для ответа на заявку. <a href="/documents/consent" target="_blank" rel="noopener noreferrer">Текст согласия</a> · <a href="/documents/privacy" target="_blank" rel="noopener noreferrer">Политика</a></span></label>
      {err('consent') && <small className="rq-error" id="rq-consent-error" role="alert">{err('consent')}</small>}
      <p className="rq-privacy"><LockSimple size={16}/>Не указывайте в заявке паспортные данные, номера карт, пароли и seed-фразы. Адрес кошелька — публичные данные, его указывать можно.</p>
      <div className="rq-actions">
        <button type="button" className="text-button" onClick={() => go(0)}><ArrowLeft size={18}/>Назад</button>
        <button type="submit" className="button gold">Далее<ArrowRight size={20}/></button>
      </div>
    </form>}

    {step === 2 && <div className="rq-documents">
      <div className="rq-columns">
        <section>
          <h3>Что понадобится для сделки</h3>
          <ul>{requiredDocuments[r.clientType].map(d => <li key={d}>{d}</li>)}</ul>
        </section>
        <section>
          <h3>Что подпишем вместе</h3>
          <ol>{signingDocuments[isPerson ? 'person' : 'business'].map(d => <li key={d}>{d}</li>)}</ol>
        </section>
      </div>
      <div className="rq-upload" aria-disabled="true">
        <FileArrowUp size={30} weight="light"/>
        <div><strong>Загрузка документов</strong><p>Станет доступна после внесения FortLite Capital в реестр Банка России. Документы будут храниться в защищённой системе на серверах в России. Сейчас их можно подготовить заранее.</p></div>
      </div>
      {state.status === 'error' && <p className="rq-warning" role="alert"><Warning size={20}/>{state.message} Телефон: <a href={phoneUrl}>{site.phoneDisplay}</a>, почта: <a href={`mailto:${site.email}`}>{site.email}</a>.</p>}
      <div className="rq-actions">
        <button type="button" className="text-button" onClick={() => go(1)}><ArrowLeft size={18}/>Изменить данные</button>
        <button type="button" className="button gold" onClick={send} disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Отправляем…' : 'Отправить заявку'}<ArrowRight size={20}/></button>
      </div>
      <p className="small-note">Заявка не является договором и не обязывает стороны. До включения компании в реестр Банка России сделки не проводятся.</p>
    </div>}
  </div>;
}
