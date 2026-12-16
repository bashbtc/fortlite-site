import test from 'node:test';
import assert from 'node:assert/strict';
import { validInn, validateDeal, overNonQualLimit, emptyRequest } from '../src/request.mjs';
import { calculateTax } from '../src/tax.mjs';
import { pickQuestions, questionBank, score, QUESTION_COUNT } from '../src/investor-test.mjs';

test('INN checksum: company and sole proprietor', () => {
  assert.equal(validInn('0274403756'), true);       // ООО «ФОРТЛАЙТ КАПИТАЛ»
  assert.equal(validInn('7707083893'), true);       // Сбербанк
  assert.equal(validInn('0274403757'), false);
  assert.equal(validInn('500100732259'), true);
  assert.equal(validInn('500100732258'), false);
});

test('deal validation points at the first wrong field per client type', () => {
  const base = { ...emptyRequest, clientType: 'company', amount: '500 000', company: 'ООО «Ромашка»', inn: '7707083893', name: 'Иванов Иван', phone: '+7 900 000-00-00', email: 'a@b.ru', purpose: 'Инвестиции', consent: true };
  assert.equal(validateDeal(base), null);
  assert.equal(validateDeal({ ...base, amount: '10 000' }).field, 'amount');
  assert.equal(validateDeal({ ...base, inn: '123' }).field, 'inn');
  assert.equal(validateDeal({ ...base, email: 'nope' }).field, 'email');
  assert.equal(validateDeal({ ...base, consent: false }).field, 'consent');
  assert.equal(validateDeal({ ...base, clientType: 'person', inn: '' }), null);
});

test('non-qualified person buying over 300 000 is flagged', () => {
  const r = { ...emptyRequest, clientType: 'person', direction: 'buy', amount: '400000', qualified: 'Нет' };
  assert.equal(overNonQualLimit(r), true);
  assert.equal(overNonQualLimit({ ...r, qualified: 'Да' }), false);
  assert.equal(overNonQualLimit({ ...r, direction: 'sell' }), false);
  assert.equal(overNonQualLimit({ ...r, amount: '300000' }), false);
});

test('tax examples from the concept', () => {
  const t = a => calculateTax({ sale: 1100000, cost: 1000000, ...a }).tax;
  assert.equal(t({ who: 'person', regime: 'ndfl' }), 13000);
  assert.equal(t({ who: 'person', regime: 'ndfl', hasDocs: false }), 143000);
  assert.equal(t({ who: 'ip', regime: 'usn6' }), 66000);
  assert.equal(t({ who: 'company', regime: 'usn15' }), 15000);
  assert.equal(t({ who: 'company', regime: 'osn' }), 25000);
  assert.equal(calculateTax({ who: 'person', regime: 'ndfl', sale: 4000000, cost: 1000000 }).tax, 402000);
  assert.equal(calculateTax({ who: 'ip', regime: 'usn15', sale: 1000000, cost: 1100000 }).tax, 10000);
  assert.equal(calculateTax({ who: 'person', regime: 'ndfl', sale: 900000, cost: 1000000 }).loss, 100000);
});

test('training test picks 8 questions covering every topic and scores them', () => {
  const qs = pickQuestions();
  assert.equal(qs.length, QUESTION_COUNT);
  assert.equal(new Set(qs).size, QUESTION_COUNT);
  assert.equal(new Set(qs.map(q => q.topic)).size, new Set(questionBank.map(q => q.topic)).size);
  assert.equal(score(qs, qs.map(q => q.answer)), 8);
  for (const q of questionBank) assert.ok(q.answer >= 0 && q.answer < q.options.length);
});

test('phone is normalised to +7 format', async () => {
  const { formatPhone, validWallet, validTelegram } = await import('../src/request.mjs');
  assert.equal(formatPhone('89001234567'), '+7 900 123-45-67');
  assert.equal(formatPhone('9001234567'), '+7 900 123-45-67');
  assert.equal(formatPhone('+7 900'), '+7 900');
  assert.equal(formatPhone(''), '+7 ');
  assert.equal(validWallet('TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf', 'TRC-20'), true);
  assert.equal(validWallet('0x' + 'a'.repeat(40), 'ERC-20'), true);
  assert.equal(validWallet('0x' + 'a'.repeat(40), 'TRC-20'), false);
  assert.equal(validTelegram('@bashbtc'), true);
  assert.equal(validTelegram('bash'), false);
});

test('usdt mode and tax calendar', async () => {
  const { usdtToRubles, taxCalendar2027 } = await import('../src/tax.mjs');
  assert.deepEqual(usdtToRubles({ quantity: 10000, buyRate: 95, sellRate: 97 }), { sale: 970000, cost: 950000 });
  for (const [date] of taxCalendar2027) {
    const d = new Date(date + 'T12:00:00');
    assert.ok(d.getDay() !== 0 && d.getDay() !== 6, `${date} is a weekend`);
  }
  assert.deepEqual([...taxCalendar2027.map(r => r[0])], [...taxCalendar2027.map(r => r[0])].sort());
});

test('wave 1: home content is consistent', async () => {
  const { dealExample, dealRules, compareRows, legalFaq } = await import('../src/home-content.mjs');
  assert.equal(dealExample.quantity * dealExample.rate, dealExample.total);
  assert.equal(dealExample.steps.length, 6);
  assert.equal(dealRules.length, 3);
  for (const [, , href] of dealRules) assert.match(href, /^\//);
  assert.ok(compareRows.length >= 6);
  for (const row of compareRows) assert.equal(row.length, 3);
  assert.ok(legalFaq.length >= 8);
  const questions = legalFaq.map(([q]) => q);
  assert.ok(questions.some(q => /законно/i.test(q)));
  assert.ok(questions.some(q => /банк запросил/i.test(q)));
});

test('wave 1: deal documents are drafts until the registry entry; complaints page carries deadlines', async () => {
  const { legalPages } = await import('../src/legal-content.mjs');
  for (const key of ['rules', 'signature']) {
    assert.equal(legalPages[key].draft, true, key);
    assert.match(legalPages[key].draftNote, /реестр/i);
    assert.ok(legalPages[key].sections.length >= 5, key);
  }
  assert.equal(legalPages.complaints.draft, undefined);
  const text = legalPages.complaints.sections.map(s => s.join(' ')).join(' ');
  assert.match(text, /15 рабочих дней/);
  assert.match(text, /10 рабочих дней/);
  assert.match(legalPages.disclosure.sections.map(s => s[1]).join(' '), /15 рабочих дней/);
  const sitemap = legalPages.sitemap.links.map(([href]) => href);
  for (const href of ['/documents/rules', '/documents/signature', '/documents/complaints', '/#deal-flow', '/#deal-rules', '/#compare']) assert.ok(sitemap.includes(href), href);
  assert.match(legalPages.risks.sections.map(s => s[1]).join(' '), /300 000/);
});

test('wave 2: deal calculator applies tiers, minimums and network fee', async () => {
  const { calculateDeal, tierFor, commissionTiers, minimums } = await import('../src/tariffs.mjs');
  assert.equal(tierFor(500_000).rate, 0.02);
  assert.equal(tierFor(1_000_000).rate, 0.02);
  assert.equal(tierFor(1_000_001).rate, 0.015);
  assert.equal(tierFor(50_000_000), commissionTiers.at(-1));
  const buy = calculateDeal({ direction: 'buy', mode: 'rub', amount: 974_000, rate: 97.4, network: 'USDT / TRC-20', clientType: 'company' });
  assert.equal(buy.commission, 19480);
  assert.equal(buy.pay, 993480);
  assert.equal(buy.receive, 9999);
  assert.equal(buy.belowMinimum, false);
  const small = calculateDeal({ direction: 'buy', mode: 'rub', amount: 100_000, rate: 97.4, clientType: 'company' });
  assert.equal(small.belowMinimum, true);
  assert.equal(calculateDeal({ direction: 'buy', mode: 'rub', amount: 100_000, rate: 97.4, clientType: 'person' }).belowMinimum, false);
  const sell = calculateDeal({ direction: 'sell', mode: 'asset', quantity: 10_000, rate: 97.4, clientType: 'ip' });
  assert.equal(sell.base, 974000);
  assert.equal(sell.receive, 974000 - 19480);
  assert.equal(sell.pay, 10000);
  assert.equal(calculateDeal({ rate: 0, amount: 100 }).pay, 0);
  assert.ok(minimums.person < minimums.company);
});
