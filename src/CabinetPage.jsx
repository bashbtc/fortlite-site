import { ArrowUpRight, LockKey } from '@phosphor-icons/react';
import { DocShell } from './DocumentPage.jsx';
import { cabinetFeatures, cabinetSteps } from './cabinet-content.mjs';

export function CabinetPage() {
  return <DocShell eyebrow="Личный кабинет" title="Всё по сделкам — в одном месте">
    <p className="document-state" role="note">Кабинет откроется после внесения FortLite Capital в реестр Банка России. Регистрация и вход пока недоступны; оставить заявку можно на главной странице.</p>
    <p className="legal-intro">В кабинете клиент проходит проверку и тест, подаёт заявки с зафиксированным курсом, видит остаток годового лимита и скачивает документы для банка и налоговой. Ничего не нужно пересылать в мессенджерах.</p>
    <div className="cabinet-login" aria-disabled="true"><LockKey size={22}/><span>Вход в кабинет</span><small>станет доступен после допуска</small></div>
    <section id="features"><h2>Что будет в кабинете</h2>
      <div className="info-docs cabinet-features">{cabinetFeatures.map(([title, text, when], i) => <div key={title}>
        <span className="info-number">{String(i + 1).padStart(2, '0')}</span>
        <span><small>{when}</small><strong>{title}</strong><span>{text}</span></span>
      </div>)}</div>
    </section>
    <section id="start"><h2>Как начать</h2>
      <ol className="info-steps">{cabinetSteps.map(s => <li key={s}>{s}</li>)}</ol>
      <p>Срок проверки документов юридического лица — до 2 рабочих дней, физического лица — в день обращения. Решение о признании квалифицированным инвестором — в течение 5 рабочих дней после подачи документов.</p>
    </section>
    <div className="info-actions">
      <a className="text-button" href="/#request">Оставить заявку сейчас<ArrowUpRight size={18}/></a>
      <a className="text-button" href="/investor">Потренировать тест<ArrowUpRight size={18}/></a>
      <a className="text-button" href="/documents/signature">Как подписываются документы<ArrowUpRight size={18}/></a>
    </div>
  </DocShell>;
}
