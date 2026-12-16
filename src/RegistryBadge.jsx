import { ArrowUpRight, SealCheck, HourglassMedium } from '@phosphor-icons/react';
import { registry, cbrRegistryUrl } from './site.mjs';

const external = { target: '_blank', rel: 'noopener noreferrer', referrerPolicy: 'no-referrer' };
const fmt = iso => new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

// Блок реестра Банка России. Пока записи нет — честный статус «готовимся»;
// в день внесения заполняется объект `registry` в site.mjs, и блок меняется сам.
export function RegistryBadge({ compact = false }) {
  if (registry.entered) {
    return <div className={compact ? 'registry-badge is-entered is-compact' : 'registry-badge is-entered'}>
      <SealCheck size={compact ? 20 : 28} weight="fill"/>
      <div>
        <strong>В реестре Банка России с {fmt(registry.date)}</strong>
        <span>Уведомление № {registry.notice}{registry.number ? ` · запись № ${registry.number}` : ''}</span>
        {!compact && <nav className="registry-badge-links">
          {registry.cardUrl && <a href={registry.cardUrl} {...external}>Карточка на cbr.ru<ArrowUpRight size={15}/></a>}
          <a href={cbrRegistryUrl} {...external}>Реестр ОООЦВ (Excel)<ArrowUpRight size={15}/></a>
          {registry.extractUrl && <a href={registry.extractUrl} {...external}>Выписка из реестра (PDF)<ArrowUpRight size={15}/></a>}
        </nav>}
      </div>
    </div>;
  }
  return <div className={compact ? 'registry-badge is-compact' : 'registry-badge'}>
    <HourglassMedium size={compact ? 20 : 28}/>
    <div>
      <strong>Записи в реестре Банка России пока нет</strong>
      <span>Готовим документы. Дата внесения, номер уведомления и ссылка на карточку появятся здесь в день записи.</span>
      {!compact && <nav className="registry-badge-links"><a href={cbrRegistryUrl} {...external}>Проверить реестр ОООЦВ (Excel)<ArrowUpRight size={15}/></a></nav>}
    </div>
  </div>;
}
