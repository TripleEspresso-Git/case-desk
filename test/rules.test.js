import test from 'node:test'; import assert from 'node:assert/strict';
import { createDesk, emptyProgram, rate, fromZoho, unwall, wall, dayOf, ROLES, countsForGoal, DEFAULTS, H, MIN, DAY, WHY } from '../src/engine.js';
import { demoState, PROGRAM } from '../src/seed.js';

const CT = s => unwall(Date.parse(s + 'Z')); // Chicago wall clock -> instant
const GOOD = { state: 'TX', type: 'Car accident', summary: 'Rear-ended', incident: '2026-05-20', facts: { care: 'In treatment', gap: 'Under 2 weeks', fault: 'Other side', cover: 'Confirmed', place: 'Road or private property', prior: 'No' }, evidence: { photos: true, police: true }, contact: { name: 'SECRETNAME', phone: 'SECRETPHONE' } };
const THREE = { ...GOOD, facts: { ...GOOD.facts, care: 'No treatment yet' }, evidence: { photos: true } }; // 3 stars
function setup(start = '2026-06-10T10:00', { mode = 'live' } = {}) {
  let t = CT(start); const mkP = () => emptyProgram({ versions: [{ from: '2020-01-01T00:00:00Z', terms: { plan: { TX: 50, IL: 50 }, quote: { TX: 1000, IL: 987654 }, monthlyFee: 100 } }], firms: [{ id: 'f1', name: 'Firm One', states: 'TX' }, { id: 'f2', name: 'Firm Two', states: 'TX' }] });
  const d = createDesk({ state: { mode, offset: 0, programs: { p1: mkP(), p2: mkP() } }, clock: () => t, seed: demoState });
  const A = (role, firm, program = 'p1') => ({ role, program, firm }), act = (r, n, id, v) => d.act(typeof r === 'string' ? A(r) : r, n, id, v);
  const at = s => t = typeof s === 'number' ? s : CT(s), send = (o = {}) => act('fernanda', 'capture', null, { ...GOOD, send: true, ...o }).id;
  const get = (id, r = 'patrick') => d.view(typeof r === 'string' ? A(r) : r).cases.find(c => c.id === id);
  return { d, A, act, at, send, get, now: () => t, plus: ms => t += ms };
}
const left = c => c.x.left;

test('answer time: 8:59, 9:00, 18:59, 19:00, weekend', () => {
  for (const [s, due] of [['2026-06-10T08:59', '2026-06-10T11:00'], ['2026-06-10T09:00', '2026-06-10T10:00'], ['2026-06-10T18:59', '2026-06-10T19:59'], ['2026-06-10T19:00', '2026-06-11T11:00'], ['2026-06-11T00:30', '2026-06-11T11:00'], ['2026-06-13T10:00', '2026-06-13T11:00'], ['2026-06-13T20:00', '2026-06-14T11:00']]) {
    const x = setup(s), id = x.send(); assert.equal(x.get(id).x.due, CT(due), s);
  }
});
test('daylight saving: spring and fall', () => {
  let x = setup('2026-03-07T20:00'), id = x.send({ incident: '2026-02-20' }); assert.equal(x.get(id).x.due, CT('2026-03-08T11:00')); assert.equal(x.get(id).x.due - x.now(), 14 * H);
  x = setup('2026-10-31T20:00'); id = x.send(); assert.equal(x.get(id).x.due - x.now(), 16 * H); assert.equal(x.get(id).x.dropAt - x.now(), 240 * H);
});
test('exact expiry accepts on its own, with nobody opening the page', () => {
  const x = setup(), id = x.send(), due = x.get(id).x.due; x.at(due - 1000); assert.equal(x.get(id).status, 'review'); x.at(due + 3 * DAY); x.d.tick();
  const c = x.d.dump().programs.p1.cases[0]; assert.equal(c.status, 'accepted'); assert.equal(c.auto, true); assert.equal(Date.parse(c.decided), due); assert.match(c.log.at(-1).text, /No answer in time/);
  assert.throws(() => x.act('rafi', 'decline', id, { reason: WHY[0] }), /ended/);
});
test('extensions: several, moved to 11 AM, monthly limit, no carry over', () => {
  const x = setup('2026-06-10T14:00'), id = x.send(); x.act('rafi', 'extend', id); assert.equal(x.get(id).x.due, CT('2026-06-11T11:00')); // 19:00 is out
  x.act('team', 'extend', id); assert.equal(x.get(id).x.due, CT('2026-06-11T15:00'));
  for (let i = 0; i < 8; i++) x.act('rafi', 'extend', id); assert.throws(() => x.act('rafi', 'extend', id), /no extensions left/); assert.equal(x.d.view(x.A('rafi')).ext.all, 10);
  x.at('2026-07-01T09:30'); assert.equal(x.d.view(x.A('rafi')).ext.used, 0);
});
test('ball: pause, resume where it was, several questions', () => {
  const x = setup(), id = x.send(); x.act('rafi', 'review', id, { reason: 'Fault is not clear', note: 'who?' }); x.at('2026-06-12T12:00');
  assert.equal(left(x.get(id)), 4 * H); assert.equal(x.get(id).status, 'hold'); x.act('fernanda', 'ask', id, { text: 'answer' }); x.at('2026-06-12T13:30'); assert.equal(left(x.get(id)), 2.5 * H);
  x.act('rafi', 'ask', id, { text: 'again' }); x.at('2026-06-13T18:00'); assert.equal(left(x.get(id)), 2.5 * H); x.act('fernanda', 'ask', id, { text: 'ok' });
  assert.equal(x.get(id).x.due, CT('2026-06-14T09:30')); // unsigned: Sunday counts
  x.act('rafi', 'extend', id); assert.equal(x.get(id).x.due, CT('2026-06-14T13:30')); x.at('2026-06-14T13:30'); assert.equal(x.get(id).status, 'accepted');
  assert.throws(() => x.act('rafi', 'review', id, { reason: 'Other', note: 'x' }));
});
test('review on Saturday, signed and not signed; buyer-owned reasons run at once', () => {
  for (const [signed, due] of [[false, '2026-06-13T14:10'], [true, '2026-06-15T12:00']]) { const x = setup('2026-06-13T10:00'), id = x.send({ signed }); x.at('2026-06-13T10:10'); x.act('rafi', 'review', id, { reason: 'Checking with my attorney', note: 'n' }); assert.equal(x.get(id).x.due, CT(due)) }
});
test('review: a paused case never expires', () => { const x = setup(), id = x.send(); x.act('rafi', 'review', id, { reason: 'Other', note: 'n' }); x.plus(90 * DAY); assert.equal(x.get(id).status, 'hold') });
test('change of answer: one second before, and at the limit', () => {
  const x = setup(), id = x.send(); x.act('rafi', 'accept', id); x.at(CT('2026-06-10T11:00') - 1000); x.act('rafi', 'decline', id, { reason: WHY[0] }); x.act('rafi', 'accept', id); x.plus(2000);
  assert.throws(() => x.act('rafi', 'decline', id, { reason: WHY[0] }), /ended/); const b = x.send(); x.act('rafi', 'decline', b, { reason: WHY[0] }); x.plus(40 * DAY); x.act('rafi', 'accept', b); assert.equal(x.get(b).status, 'accepted');
});
test('decline: comment only with Other; a signed one can be offered to others and not taken back', () => {
  const x = setup(), id = x.send({ signed: true }); assert.throws(() => x.act('rafi', 'decline', id, { reason: 'Other' }), /details/); assert.throws(() => x.act('rafi', 'decline', id, {}), /reason/); x.act('rafi', 'decline', id, { reason: 'Duplicate' });
  x.act('fernanda', 'release', id); assert.throws(() => x.act('rafi', 'accept', id), /no longer available/); const s = JSON.stringify(x.d.view(x.A('rafi'))); assert.ok(!/another attorney|released/.test(s)); assert.equal(x.get(id, 'rafi').gone, true);
});
test('signing: 4 stars or more on the first call, the rest after acceptance', () => {
  const x = setup(); assert.throws(() => x.send({ ...THREE, signed: true }), /after the client accepts/); const id = x.send(THREE); assert.equal(x.get(id).quality, 3);
  assert.throws(() => x.act('fernanda', 'sign', id), /accept/); assert.throws(() => x.act('fernanda', 'retainer', id, { file: 'z', kind: 'pdf' }), /accept/); x.act('rafi', 'accept', id); x.act('fernanda', 'retainer', id, { file: 'z', kind: 'pdf' }); assert.ok(x.get(id).signed);
  const b = x.send(); x.act('fernanda', 'sign', b); assert.ok(x.get(b).signed);
});
test('stages ask for what they need; not signed is not billed', () => {
  const x = setup(), id = x.send(); x.act('rafi', 'accept', id); assert.throws(() => x.act('fernanda', 'stage', id, { stage: 'info' }), /Spanish/); assert.throws(() => x.act('fernanda', 'stage', id, { stage: 'scheduled', signAt: '2020-01-01' }), /future/);
  x.act('fernanda', 'stage', id, { stage: 'locate', note: 'INTERNALNOTE' }); assert.ok(!JSON.stringify(x.d.view(x.A('rafi'))).includes('INTERNALNOTE')); x.act('fernanda', 'nosign', id, { reason: 'Does not answer' }); assert.equal(x.d.view(x.A('patrick')).toBill.lines.length, 0);
});
test('name, phone and retainer appear only after acceptance', () => {
  const x = setup(), id = x.send({ signed: true }); x.act('fernanda', 'retainer', id, { file: 'RET1', kind: 'pdf' }); const see = () => JSON.stringify(x.d.view(x.A('rafi')));
  assert.ok(!/SECRETNAME|SECRETPHONE|RET1/.test(see())); assert.deepEqual(x.get(id, 'rafi').retainers, [{ locked: true }]); assert.equal(x.d.mayOpen(x.A('rafi'), 'RET1'), false);
  x.act('rafi', 'accept', id); assert.match(see(), /SECRETNAME/); assert.equal(x.d.mayOpen(x.A('rafi'), 'RET1'), true); x.act('rafi', 'decline', id, { reason: WHY[0] }); assert.ok(!/SECRETNAME|RET1/.test(see()));
});
const signedCase = x => { const id = x.send({ signed: true }); x.act('rafi', 'accept', id); return id };
const sendBill = x => { const { id } = x.act('patrick', 'bill'); x.act('patrick', 'invoice', id, { to: 'sent' }); return x.d.view(x.A('patrick')).invoices.find(i => i.id === id) };
test('drop: credited before hour 240, allowed without credit from hour 240', () => {
  for (const [ms, total, status] of [[240 * H - 1000, -250, true], [240 * H, 0, false]]) {
    const x = setup(), id = signedCase(x); sendBill(x); x.plus(ms); x.act('rafi', 'drop', id, { text: 'gone' }); assert.throws(() => x.act('patrick', 'bill'), /nothing/); x.act('fernanda', 'recover', id, { back: false, text: 'no luck' });
    if (status) { assert.equal(x.get(id).credit, null); x.act('alex', 'answerRemove', id, { yes: true }) } assert.equal(x.get(id).credit, status);
    const l = x.d.view(x.A('patrick')); const lines = l.toBill.lines.concat(); assert.equal(lines.reduce((t, l) => t + l.amount, 0) + l.invoices.filter(i => i.status === 'draft').reduce((t, i) => t + 0 * i.total, 0), total);
    assert.equal(l.goal.count, status ? 0 : 1);
  }
});
test('firm drop goes back to Rafi, does not restart the 240 hours, and the provider does not see it', () => {
  const x = setup(), id = signedCase(x), F1 = x.A('firm', 'f1'), end = x.get(id).x.dropAt; x.act('team', 'assign', id, { firm: 'f1' }); x.act(F1, 'message', id, { text: 'MSGONE' }); x.plus(239 * H); x.act(F1, 'firmDrop', id, { text: 'FIRMDROPTEXT' });
  assert.equal(x.get(id).status, 'accepted'); assert.equal(x.get(id, 'rafi').firmDrop.reason, 'FIRMDROPTEXT'); for (const r of ['fernanda', 'alex', 'patrick', 'agent']) assert.ok(!/FIRMDROPTEXT|MSGONE/.test(JSON.stringify(x.d.view(x.A(r)))), r);
  x.act('rafi', 'assign', id, { firm: 'f2' }); assert.equal(x.get(id).x.dropAt, end); assert.ok(!JSON.stringify(x.d.view(x.A('firm', 'f2'))).includes('MSGONE')); assert.equal(x.d.view(F1).cases.length, 0);
  x.plus(2 * H); x.act(x.A('firm', 'f2'), 'firmDrop', id, { text: 'late' }); assert.equal(x.get(id, 'rafi').firmDrop.late, true);
});
test('a case is billed once and credited once, even with drop, removal and dispute together', () => {
  const x = setup(), id = signedCase(x); assert.equal(sendBill(x).total, 250); assert.throws(() => x.act('patrick', 'bill'), /nothing/);
  x.act('fernanda', 'askRemove', id, { text: 'dup' }); x.act('rafi', 'dispute', id, { type: 'The bonus', text: 't' }); x.act('rafi', 'drop', id, { text: 'd' }); assert.throws(() => x.act('patrick', 'bill'), /nothing/);
  x.act('alex', 'answerRemove', id, { yes: true }); assert.equal(x.get(id).status, 'removed'); assert.throws(() => x.act('patrick', 'bill'), /nothing/); // open dispute: wait
  x.act('patrick', 'answerDispute', 'D-1', { outcome: 'credit', text: 'ok' }); assert.equal(sendBill(x).total, -250); assert.throws(() => x.act('patrick', 'bill'), /nothing/);
});
test('drafts follow the case until they are sent; a billed case cannot be declined', () => {
  const x = setup(), a = signedCase(x), b = signedCase(x); const { id } = x.act('patrick', 'bill'); assert.throws(() => x.act('patrick', 'bill'), /already a draft/); x.act('rafi', 'decline', a, { reason: WHY[0] });
  const i = x.d.view(x.A('patrick')).invoices.find(i => i.id === id); assert.deepEqual(i.lines.map(l => l.case), [b]); assert.equal(x.d.view(x.A('rafi')).invoices.length, 0); x.act('patrick', 'invoice', id, { to: 'sent' }); assert.throws(() => x.act('rafi', 'decline', b, { reason: WHY[0] }), /ended/); assert.equal(id, 'CL-2606101');
});
test('missing retainer does not hold the bonus: signing is an internal step', () => { const x = setup(); signedCase(x); assert.equal(x.d.view(x.A('patrick')).toBill.lines.length, 1); assert.ok(!/not here yet|missing the retainer/.test(JSON.stringify(x.d.view(x.A('rafi'))))) });
test('automatic drafts: weekly bonus, monthly fee, month-end report', () => {
  const x = setup(); signedCase(x); sendBill(x); { const f = x.act('patrick', 'billFee').id; x.act('patrick', 'invoice', f, { to: 'sent' }) } x.act('robot', 'spend', null, { day: '2026-06-10', platform: 'meta', state: 'TX', amount: 500 }); signedCase(x); x.plus(7 * DAY); let v = x.d.view(x.A('patrick')); assert.equal(v.invoices.filter(i => i.kind === 'bonus' && i.status === 'draft').length, 1);
  x.at('2026-07-10T10:00'); v = x.d.view(x.A('patrick')); assert.equal(v.invoices.filter(i => i.kind === 'fee').length, 2); assert.equal(v.reports[0].id, '2026-06'); assert.equal(x.d.view(x.A('rafi')).reports.length, 0); x.act('patrick', 'sendReport', '2026-06'); assert.equal(x.d.view(x.A('rafi')).reports.length, 1);
});
test('disputes: nobody answers their own, one open per case, exception for the provider', () => {
  const x = setup(), id = signedCase(x), D = { type: 'The bonus', text: 't' }; x.act('alex', 'dispute', id, D); assert.throws(() => x.act('rafi', 'dispute', id, D), /already/); for (const r of ['alex', 'patrick']) assert.throws(() => x.act(r, 'answerDispute', 'D-1', { outcome: 'keep', text: 'x' }), /other side/); assert.throws(() => x.act('patrick', 'withdrawDispute', 'D-1'), /person who opened/); assert.throws(() => x.act('team', 'answerDispute', 'D-1', { outcome: 'keep', text: 'x' }), /role/);
  assert.equal(x.d.view(x.A('patrick')).toBill.lines.length, 0); x.act('rafi', 'answerDispute', 'D-1', { outcome: 'keep', text: 'x' }); assert.equal(x.d.view(x.A('patrick')).toBill.lines.length, 1);
  x.act('rafi', 'dispute', id, D); assert.throws(() => x.act('rafi', 'answerDispute', 'D-2', { outcome: 'keep', text: 'x' }), /other side/); assert.throws(() => x.act('alex', 'answerDispute', 'D-2', { outcome: 'forced', text: 'x' }), /only for/); x.act('rafi', 'withdrawDispute', 'D-2'); x.plus(300 * H); x.act('rafi', 'dispute', id, D);
  const b = x.send(); x.act('rafi', 'decline', b, { reason: WHY[0] }); x.act('patrick', 'dispute', b, D); x.act('rafi', 'answerDispute', 'D-4', { outcome: 'forced', text: 'fair' }); assert.equal(x.d.view(x.A('patrick')).toBill.lines.length, 1);
});
test('70% goal counts exactly what rule 24 says', () => {
  const b = { sent: '2026-06-01', quality: 3, ko: [] }, S = { ...b, signed: '2026-06-01' };
  for (const [c, n] of [[{ ...S, status: 'accepted' }, true], [{ ...S, status: 'review' }, true], [{ ...b, status: 'declined' }, true], [{ ...S, status: 'declined' }, true], [{ ...b, status: 'accepted' }, false], [{ ...b, status: 'lost' }, false], [{ ...S, status: 'removed' }, false], [{ ...S, status: 'dropped', credit: true }, false], [{ ...S, status: 'dropped', credit: false }, true], [{ ...S, status: 'accepted', nocount: true }, false], [{ ...b, status: 'declined', quality: 1 }, false], [{ ...b, status: 'review' }, false], [{ ...b, status: 'lost', forced: true }, true]]) assert.equal(countsForGoal(c), n, JSON.stringify(c));
});
test('stars: weights, floor, blocked cases, raising needs a reason, Zoho is reversed', () => {
  assert.equal(rate(GOOD).n, 5); assert.equal(rate({ ...GOOD, evidence: {} }).n, 4); assert.equal(rate({ facts: { care: 'No treatment yet', gap: 'Over 4 weeks', fault: 'Shared', cover: 'Unknown' } }).n, 1.5); assert.deepEqual([1, 1.5, 3, 4.5, 5].map(fromZoho), [5, 4.5, 3, 1.5, 1]); assert.throws(() => fromZoho(0));
  const x = setup(); for (const [k, v] of [['fault', 'The person'], ['cover', 'None'], ['place', 'Public or tribal property'], ['prior', 'Yes']]) assert.throws(() => x.send({ facts: { ...GOOD.facts, [k]: v }, quality: 5, over: 'please' }), /not offered/, k);
  assert.throws(() => x.send({ incident: '2025-06-09' }), /year/); x.send({ incident: '2025-06-10' }); assert.throws(() => x.send({ quality: 1.5 }), /Below|below/); assert.throws(() => x.send({ ...THREE, quality: 4 }), /deserves/); x.send({ ...THREE, quality: 4, over: 'MRI' }); x.send({ quality: 2.5 }); assert.equal(x.d.dump().programs.p1.cases.length, 3);
  const { id } = x.act('robot', 'importCase', null, { ...GOOD, zoho: 1.5 }); assert.equal(x.get(id).quality, 4.5); assert.equal(x.get(id).status, 'draft');
});
test('a case keeps the rules it was offered with', () => { const x = setup(), id = x.send(); x.act('alex', 'terms', null, { terms: { answerMins: 2880, bonus: 300 } }); assert.equal(left(x.get(id)), 60 * MIN); const b = x.send(); assert.equal(left(x.get(b)), 48 * H); x.act('patrick', 'terms', null, { terms: { bonus: 999 }, from: '2026-06-20' }); assert.equal(x.d.view(x.A('patrick')).terms.bonus, 300); x.at('2026-06-20T00:01'); assert.equal(x.d.view(x.A('patrick')).terms.bonus, 999) });
test('history: only grows and cannot be changed through what a person receives', () => { const x = setup(), id = x.send(), v = x.d.view(x.A('patrick')); v.cases[0].log.length = 0; v.cases[0].status = 'accepted'; assert.ok(x.get(id).log.length); assert.equal(x.get(id).status, 'review') });
test('a refused action changes nothing', () => { const x = setup(), id = x.send(), a = JSON.stringify(x.d.dump()); assert.throws(() => x.act('fernanda', 'accept', id)); assert.throws(() => x.act('rafi', 'decline', id, { reason: 'Other' })); assert.throws(() => x.act('rafi', '__proto__', id)); assert.throws(() => x.act('rafi', 'constructor', id)); assert.equal(JSON.stringify(x.d.dump()), a) });
test('a second provider sees and touches nothing of the first', () => { const x = setup(), id = x.send(); for (const r of Object.keys(ROLES).filter(r => r !== 'robot')) assert.equal(x.d.view(x.A(r, 'f1', 'p2')).cases.length, 0); assert.throws(() => x.act(x.A('rafi', '', 'p2'), 'accept', id), /not found/); assert.throws(() => x.d.view(x.A('patrick', '', 'nope')), /access/) });
test('reset and moving time never touch real data', () => { const x = setup(), id = x.send(); assert.throws(() => x.act('patrick', 'reset'), /not the demo/); assert.throws(() => x.act('patrick', 'advance', null, { hours: 1 }), /only moves/); assert.ok(x.get(id)); const y = setup(undefined, { mode: 'demo' }); assert.throws(() => y.act('rafi', 'reset'), /Only Patrick/); y.act('patrick', 'reset'); assert.ok(y.d.dump().programs[PROGRAM]) });

test('every role against every action', () => {
  const ok = { capture: 'patrick fernanda agent', send: 'patrick fernanda', discard: 'patrick fernanda', importCase: 'patrick robot', accept: 'rafi team', decline: 'rafi team', review: 'rafi team', extend: 'rafi team', ask: 'patrick fernanda rafi team', note: 'patrick alex fernanda', stage: 'patrick fernanda', sign: 'patrick fernanda', retainer: 'patrick fernanda', nosign: 'patrick fernanda', photo: 'patrick fernanda agent', unphoto: 'patrick fernanda', release: 'patrick fernanda', drop: 'rafi team', recover: 'patrick fernanda', askRemove: 'patrick fernanda', answerRemove: 'patrick alex', addFirm: 'patrick rafi', assign: 'rafi team', firmDrop: 'firm', message: 'rafi team firm', dispute: 'patrick alex rafi', answerDispute: 'patrick alex rafi', withdrawDispute: 'patrick alex rafi', bill: 'patrick', billFee: 'patrick', invoice: 'patrick rafi', spend: 'patrick robot', report: 'patrick', sendReport: 'patrick', proposal: 'patrick alex', terms: 'patrick alex' };
  const x = setup(), id = x.send(); x.act('patrick', 'billFee'); const inv = x.d.view(x.A('patrick')).invoices[0].id;
  for (const [n, who] of Object.entries(ok)) for (const r of Object.keys(ROLES)) { let m = ''; try { x.d.act(x.A(r, 'f1'), n, n === 'invoice' ? inv : id, n === 'invoice' ? { to: 'nope' } : { quality: 99 }) } catch (e) { m = e.message } const denied = /Your role cannot do this|Unknown action/.test(m); if (n === 'invoice' && r === 'alex') continue; assert.equal(!denied, who.split(' ').includes(r), `${r} ${n}: ${m}`) }
  assert.throws(() => x.act('alex', 'invoice', inv, { to: 'sent' }));
});
test('what each role receives, over the whole demo month', () => {
  const now = Date.parse('2026-12-25T19:00Z'), d = createDesk({ state: demoState(now), clock: () => now, seed: demoState }), V = (role, firm) => d.view({ role, firm, program: PROGRAM }), all = d.dump().programs[PROGRAM], J = JSON.stringify;
  for (const f of all.firms) { const v = V('firm', f.id), s = J(v); assert.deepEqual(v.cases.map(c => c.id).sort(), all.cases.filter(c => c.firm === f.id && c.status === 'accepted').map(c => c.id).sort()); for (const k of ['quality', 'log', 'invoices', 'disputes', 'terms', 'bonus', 'spend', 'removal', 'hold', 'reason', 'sent', 'campaign']) assert.ok(!s.includes(`"${k}"`), 'firm receives ' + k); const other = all.cases.find(c => c.firm && c.firm !== f.id && c.status === 'accepted'); assert.throws(() => d.act({ role: 'firm', firm: f.id, program: PROGRAM }, 'firmDrop', other.id, { text: 'x' }), /not found/) }
  assert.equal(V('firm', '').cases.length, 0);
  for (const r of ['rafi', 'team']) { const s = J(V(r)); for (const k of ['alerts', 'removal', 'released', 'suggestions', 'campaigns', 'over', '"vis":"cl"']) assert.ok(!s.includes(k.includes(':') ? k : `"${k}"`), r + ' receives ' + k); assert.ok(!s.includes('Offered to another attorney')); assert.ok(V(r).cases.every(c => c.status !== 'draft')) }
  assert.ok(!/TX":/.test(J(V('rafi').days))); assert.equal(V('rafi').spend, undefined);
  for (const r of ['team', 'fernanda', 'agent']) { const s = J(V(r)); for (const k of ['invoices', 'disputes', 'spend', 'days', 'bonus', 'monthlyFee', 'quote', 'waived', 'disp']) assert.ok(!s.includes(`"${k}"`), r + ' receives ' + k) }
  assert.equal(V('alex').alerts, undefined); assert.ok(!J(V('alex')).includes('"quote"')); assert.equal(V('patrick').alerts.length, 1); assert.ok(V('agent').cases.every(c => c.by === 'agent'));
  const sum = {}; all.invoices.flatMap(i => i.lines).filter(l => l.case).forEach(l => sum[l.case] = (sum[l.case] || 0) + l.amount); assert.ok(Object.values(sum).every(n => n === 0 || n === 250));
});
test('campaign suggestion after 3 equal reasons, decided only by Patrick or Alex', () => { const x = setup(); for (let i = 0; i < 3; i++) { assert.equal(x.d.view(x.A('alex')).suggestions.length, 0); x.act('rafi', 'decline', x.send(), { reason: 'Injuries too minor' }) } assert.equal(x.d.view(x.A('alex')).suggestions[0].n, 3); x.act('alex', 'proposal', null, { reason: 'Injuries too minor', yes: true }); assert.equal(x.d.view(x.A('alex')).suggestions.length, 0) });
