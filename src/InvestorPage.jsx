import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, X } from '@phosphor-icons/react';
import { DocShell } from './DocumentPage.jsx';
import { pickQuestions, score, PASS_SCORE, QUESTION_COUNT } from './investor-test.mjs';

function TrainingTest() {
  const [questions, setQuestions] = useState(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const start = () => { setQuestions(pickQuestions()); setIndex(0); setAnswers([]); };

  if (!questions) return <div className="quiz-card quiz-intro">
    <p>{QUESTION_COUNT} вопросов о регулировании, видах цифровых валют, безопасности, блокировках и волатильности. Для зачёта нужно ответить правильно минимум на {PASS_SCORE}. После каждого ответа — пояснение.</p>
    <button type="button" className="button gold" onClick={start}>Начать тренировку<ArrowRight size={20}/></button>
  </div>;

  if (index >= questions.length) {
    const total = score(questions, answers);
    const passed = total >= PASS_SCORE;
    return <div className="quiz-card quiz-result" role="status">
      <p className="registry-kicker">Тренировочный режим</p>
      <p className="quiz-score">{total} из {questions.length}</p>
      <h3>{passed ? 'Вы бы сдали тест' : 'Пока не хватает правильных ответов'}</h3>
      <p>{passed ? 'Знаний достаточно для зачёта.' : `Для зачёта нужно минимум ${PASS_SCORE} правильных ответов. Перечитайте пояснения и попробуйте ещё раз — вопросы каждый раз новые.`} Результат тренировки не сохраняется и не засчитывается: зачётное тестирование станет доступно после внесения FortLite Capital в реестр Банка России.</p>
      <div className="rq-actions"><button type="button" className="text-button" onClick={start}>Пройти ещё раз</button><a className="button gold" href="/#request">Оставить заявку<ArrowRight size={20}/></a></div>
    </div>;
  }

  const q = questions[index];
  const chosen = answers[index];
  const answered = chosen !== undefined;
  return <div className="quiz-card">
    <div className="quiz-head"><span>Вопрос {index + 1} из {questions.length}</span><span>{q.topic}</span></div>
    <div className="quiz-progress" aria-hidden="true"><i style={{ width: `${(index / questions.length) * 100}%` }}/></div>
    <h3>{q.q}</h3>
    <div className="quiz-options" role="radiogroup" aria-label={q.q}>
      {q.options.map((o, i) => {
        const cls = !answered ? '' : i === q.answer ? 'is-right' : i === chosen ? 'is-wrong' : 'is-dim';
        return <button type="button" role="radio" aria-checked={chosen === i} key={o} className={`quiz-option ${cls}`} disabled={answered} onClick={() => setAnswers(a => { const next = [...a]; next[index] = i; return next; })}>
          {answered && i === q.answer && <Check size={18}/>}{answered && i === chosen && i !== q.answer && <X size={18}/>}<span>{o}</span>
        </button>;
      })}
    </div>
    {answered && <div className="quiz-why" role="status"><strong>{chosen === q.answer ? 'Верно.' : 'Неверно.'}</strong> {q.why}</div>}
    {answered && <button type="button" className="button gold" onClick={() => setIndex(index + 1)}>{index + 1 < questions.length ? 'Следующий вопрос' : 'Посмотреть результат'}<ArrowRight size={20}/></button>}
  </div>;
}

export function InvestorPage() {
  return <DocShell eyebrow="Для покупателей цифровой валюты" title="Тест инвестора и статус квалифицированного инвестора">
    <p className="legal-intro">Перед покупкой цифровой валюты закон требует пройти тестирование и ознакомиться с рисками. Это касается всех физических лиц, в том числе квалифицированных инвесторов. Лимит покупки зависит не от теста, а от статуса.</p>
    <div className="doc-table-wrap"><table className="doc-table">
      <thead><tr><th></th><th>Тестирование</th><th>Статус квалифицированного инвестора</th></tr></thead>
      <tbody>
        <tr><td>Зачем</td><td>Допуск к покупке цифровой валюты</td><td>Покупка сверх 300 000 ₽ в год у одного посредника и доступ к активам вне перечня Банка России</td></tr>
        <tr><td>Для кого</td><td>Все покупатели — физические лица</td><td>Физические лица, которые соответствуют критериям</td></tr>
        <tr><td>Как</td><td>8 вопросов по базовому стандарту, зачёт — от 7 правильных ответов</td><td>Заявление и документы, подтверждающие соответствие критериям</td></tr>
        <tr><td>Срок</td><td>Результат действует год</td><td>Статус сохраняется, сведения периодически подтверждаются</td></tr>
      </tbody>
    </table></div>
    <section id="test"><h2>Тренировочный тест</h2>
      <p className="document-state" role="note">Результат не засчитывается. Зачётное тестирование будет доступно после внесения FortLite Capital в реестр Банка России.</p>
      <TrainingTest/>
    </section>
    <section id="status"><h2>Статус квалифицированного инвестора</h2>
      <p>Неквалифицированный инвестор может купить у одного посредника — брокера, управляющего или организации, осуществляющей обмен цифровых валют, — не больше чем на 300 000 ₽ за календарный год и только биткоин, эфир или USDT. Для квалифицированного инвестора этих ограничений нет.</p>
      <p>Статус присваивается по заявлению, если подтверждено соответствие одному из критериев, установленных законодательством о рынке ценных бумаг и актами Банка России: размер имущества, доход, опыт работы или операций либо квалификационный экзамен. Подтверждением служат выписки, справки, сертификаты и другие документы.</p>
      <p>Порядок признания и полный перечень документов для клиентов FortLite Capital опубликуем после внесения компании в реестр. Если статус уже присвоен другим посредником, понадобится выписка из его реестра квалифицированных инвесторов.</p>
      <a className="text-button doc-external" href="https://www.cbr.ru/press/event/?id=32964" target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Сообщение Банка России о правилах для неквалифицированных инвесторов<ArrowUpRight size={18}/></a>
    </section>
  </DocShell>;
}
