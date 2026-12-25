// Case Desk rules engine. No screen code here: every rule, permission and clock lives in this file,
// so the same rules can later run on a server. Every change goes through desk.act(), every read through desk.view().
export const MIN = 6e4, H = 36e5, DAY = 864e5;
export const NAME = { draft: 'Not sent yet', review: 'Offered', hold: 'Needs review', accepted: 'Accepted', declined: 'Declined', dropped: 'Dropped', removed: 'Removed', lost: 'Not signed' };
export const STG = { tosign: 'Ready to sign', locate: 'Pending locate', info: 'Waiting on client information', scheduled: 'Scheduled to sign' };
export const HOLD = ['Treatment details missing', 'Photos or report missing', 'Insurance not confirmed', 'Fault is not clear', 'I need to speak with the person', 'Checking with the buying firm', 'Checking with my attorney', 'Other'];
export const MINE = ['Checking with the buying firm', 'Checking with my attorney'];
export const WHY = ['Treatment missing or stopped', 'Evidence missing', 'Person at fault or no negligence', 'Public or tribal property', 'No insurance or unknown responsible party', 'Injuries too minor', 'Already has an attorney', 'Incident too old', 'Outside my coverage area', 'Duplicate', 'Other'];
export const NOSIGN = ['Does not answer', 'Signed with someone else', 'Changed their mind', 'The facts changed'];
export const DTYPES = ['The bonus', 'The case does not meet the criteria', 'A declined case did meet the criteria', 'A deadline', 'Something else'];
export const OUTCOME = { credit: 'Bonus not charged', nocount: 'Does not count toward the goal', keep: 'The rule stands', forced: 'Exception in favor of Conexión Legal', withdrawn: 'Withdrawn' };
export const EVID = [['photos', 'Photos'], ['police', 'Police report'], ['ins', 'Insurance information'], ['medical', 'Medical records']];
export const TYPES = ['Car accident', 'Truck accident', 'Slip and fall', 'Other injury'];
export const FACT = {
  care: ['Treatment', ['In treatment', 'Treated once', 'Appointment booked', 'No treatment yet']],
  gap: ['Time since last treatment', ['Under 2 weeks', '2 to 4 weeks', 'Over 4 weeks', 'Not treated yet']],
  fault: ['Who was at fault', ['Other side', 'Not clear', 'Shared', 'The person']],
  cover: ['Insurance', ['Confirmed', 'Identified, not confirmed', 'Unknown', 'None']],
  place: ['Where it happened', ['Road or private property', 'Public or tribal property']],
  prior: ['Already has an attorney', ['No', 'Yes']],
};
export const CUT = { 'Treated once': .5, 'Appointment booked': .5, 'No treatment yet': 1.5, '2 to 4 weeks': .5, 'Over 4 weeks': 1.5, 'Not clear': 1, 'Shared': 1.5, 'Identified, not confirmed': .5, 'Unknown': 1.5, 'No report': .5, 'No photos': .5 };
const KO = { fault: 'The person', cover: 'None', place: 'Public or tribal property', prior: 'Yes' };
export const TZS = { AZ: 'America/Phoenix', GA: 'America/New_York', FL: 'America/New_York', NV: 'America/Los_Angeles', CA: 'America/Los_Angeles' };
export const DEFAULTS = { answerMins: 60, ansOpen: 9, ansClose: 19, morning: 11, dropHours: 240, holdHours: 4, extHours: 4, extPct: .1, open: 8, close: 19, bonus: 250, threshold: .7, over: .15, signStars: 4, minStars: 2, billEvery: 7, timeout: 'accept', monthlyFee: 0, plan: {}, quote: {}, cut: CUT, start: '', billTo: '' };
const FROZEN = ['answerMins', 'ansOpen', 'ansClose', 'morning', 'dropHours', 'holdHours', 'extHours', 'open', 'close', 'bonus', 'timeout', 'signStars', 'minStars', 'cut'];

export const ROLES = {
  patrick: { name: 'Patrick', side: 'cl', can: 'capture send ask note stage recover ads spend bill money terms alerts live askrm okrm dispute firms emails reset import' },
  alex: { name: 'Alex', side: 'cl', can: 'ads money terms live okrm dispute note emails' },
  fernanda: { name: 'Fernanda', side: 'cl', can: 'capture send ask note stage recover live askrm emails' },
  agent: { name: 'Call center agent', side: 'cl', can: 'capture' },
  rafi: { name: 'Rafi', side: 'buyer', can: 'decide ask drop approve money total live dispute firms assign emails' },
  team: { name: 'Rafi’s team', side: 'buyer', can: 'decide ask drop live assign emails' },
  firm: { name: 'Buying firm', side: 'firm', can: 'own emails' },
  robot: { name: 'Integrations', side: 'robot', can: 'import spend' },
};
export const CAN = [['Record an intake and upload evidence', 'capture'], ['Send new cases', 'send'], ['Ask and answer questions', 'ask'], ['Accept, mark as needs review, decline, extend', 'decide'], ['Move signing stages, upload the retainer', 'stage'], ['See only the cases assigned to them', 'own'], ['Drop a signed case, back to Rafi', 'own'], ['Assign a case to a firm', 'assign'], ['Add firms', 'firms'], ['Open and answer disputes', 'dispute'], ['Report a drop', 'drop'], ['Work on a reported drop', 'recover'], ['Ask to remove an accepted case', 'askrm'], ['Approve removing an accepted case', 'okrm'], ['See campaigns and ad spend by state', 'ads'], ['See total ad spend', 'total'], ['See cost against the quote, send the month-end report', 'alerts'], ['See invoices', 'money'], ['Prepare and send invoices', 'bill'], ['Approve or question invoices', 'approve'], ['Approve changes to filters and terms', 'terms']];
export const can = (role, p) => !!ROLES[role] && ROLES[role].can.split(' ').includes(p);

export class RuleError extends Error { }
const no = m => { throw new RuleError(m) };
const clone = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const iso = t => new Date(t).toISOString();
const ms = d => Date.parse(d);
const sum = (a, f) => a.reduce((t, x) => t + (+f(x) || 0), 0);

/* ---------- Chicago time ---------- */
const FMT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
/** Chicago wall clock for an instant, written as if it were UTC. */
export const wall = t => { const p = {}; for (const x of FMT.formatToParts(t)) p[x.type] = +x.value; return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) + (((t % 1000) + 1000) % 1000) };
/** The instant when the Chicago wall clock shows w. */
export const unwall = w => { let t = w + 6 * H; for (let i = 0; i < 2; i++) t += w - wall(t); return t };
const midnight = w => Math.floor(w / DAY) * DAY;
export const dayOf = t => iso(wall(t)).slice(0, 10);
export const monthOf = t => dayOf(t).slice(0, 7);
/** Instant for hour h of the Chicago day that is n days before the day of t. */
export const dayAt = (t, n, h) => unwall(midnight(wall(t)) - n * DAY + h * H);
const inWindow = (t, r) => { const h = (wall(t) % DAY) / H; return h >= r.ansOpen && h < r.ansClose };
const nextMorning = (t, r) => { const w = wall(t); return unwall(midnight(w) + r.morning * H + ((w % DAY) / H >= r.ansClose ? DAY : 0)) };
const workdays = function* (from, all, r) { for (let d = midnight(wall(from)); ; d += DAY) { const w = new Date(d).getUTCDay(); if (all || (w !== 0 && w !== 6)) yield [unwall(d + r.open * H), unwall(d + r.close * H)] } };
/** Review time that runs between two instants. */
export const workBetween = (a, b, all, r) => { let t = 0; if (b <= a) return 0; for (const [o, c] of workdays(a, all, r)) { if (o >= b) return t; t += Math.max(0, Math.min(b, c) - Math.max(a, o)) } };
/** The instant when `left` ms of review time run out. */
export const workAdd = (from, left, all, r) => { for (const [o, c] of workdays(from, all, r)) { const s = Math.max(from, o); if (c - s <= 0) continue; if (left <= c - s) return s + left; left -= c - s } };

/* ---------- ratings ---------- */
export const fromZoho = z => { z = +z; if (!(z >= 1 && z <= 5)) no('The Zoho rating must be between 1 and 5.'); return 6 - z };
export const rate = (c, cut = CUT, at = Date.now()) => {
  const f = c.facts || {}, why = [], ko = []; let n = 5;
  for (const k in FACT) { const v = f[k]; if (v && KO[k] === v) ko.push(FACT[k][0] + ': ' + v.toLowerCase()); else if (cut[v]) { n -= cut[v]; why.push(FACT[k][0] + ': ' + v.toLowerCase()) } }
  if (c.incident) { const d = new Date(c.incident + 'T00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + 1); if (dayOf(at) > d.toISOString().slice(0, 10)) ko.push('Incident more than a year ago') }
  [['police', 'No report'], ['photos', 'No photos']].forEach(([k, t]) => { if (!c.evidence?.[k]) { n -= cut[t] || 0; why.push(t) } });
  return { n: ko.length ? 1 : Math.max(1.5, Math.round(n * 2) / 2), why, ko };
};
export const doWhat = n => n >= 4 ? 'Sign on the first call' : n >= 3 ? 'Client confirms, then we sign the same day' : n >= 2 ? 'Client confirms before we sign' : 'Not offered';
export const parseCampaign = n => { const m = /^CL-Nebula-PI-([A-Z]{2})-(Meta|Google)-(Form|DM|Call)(-\d+)?$/.exec(String(n || '').trim()); return m && { state: m[1], platform: m[2], format: m[3] } };

/* ---------- one program: terms, clocks, money ---------- */
export const terms = (P, now) => { const v = P.versions.filter(v => ms(v.from) <= now); return Object.assign({}, DEFAULTS, ...v.map(x => x.terms)) };
const rulesOf = (P, c, now) => ({ ...terms(P, now), ...(c.rules || {}) });
const exts = (c, phase) => (c.exts || []).filter(x => x.phase === phase).length;
export const dueAt = (c, r, n = exts(c, 'review')) => { const t = ms(c.sent); let d = inWindow(t, r) ? t + r.answerMins * MIN : nextMorning(t, r); for (; n > 0; n--) { d += r.extHours * H; if (!inWindow(d, r)) d = nextMorning(d, r) } return d };
const paused = c => c.status === 'hold' && c.hold.ball === 'cl';
const usedAt = (c, r, now) => c.hold.used + (c.hold.ball === 'buyer' ? workBetween(ms(c.hold.since), now, c.hold.all, r) : 0);
const holdLeft = (c, r, now) => (r.holdHours + exts(c, 'hold') * r.extHours) * H - usedAt(c, r, now);
/** When the buyer's time runs out. 0 while the provider owes an answer. */
export const deadline = (c, r) => c.status === 'review' ? dueAt(c, r) : c.status !== 'hold' || paused(c) ? 0 : workAdd(ms(c.hold.since), (r.holdHours + exts(c, 'hold') * r.extHours) * H - c.hold.used, c.hold.all, r);
const dropAt = (c, r) => ms(c.sent) + r.dropHours * H;
const meets = c => c.status !== 'draft' && !!c.sent && c.quality >= 2 && !(c.ko || []).length;
const billedLines = (P, id) => P.invoices.filter(i => i.status !== 'draft').flatMap(i => i.lines.filter(l => l.case === id).map(l => ({ ...l, invoice: i.id })));
const net = (P, id) => sum(billedLines(P, id), l => l.amount);
const openDispute = (P, id) => P.disputes.some(d => d.case === id && d.status === 'open');
/** What this case should have cost in total. null means "wait": nothing is billed or credited yet. */
const owed = (P, c, r) => {
  if (openDispute(P, c.id) || (c.status === 'dropped' && c.credit == null)) return null;
  if (c.waived || c.nocount) return 0;
  if (c.forced) return r.bonus;
  return c.signed && meets(c) && (c.status === 'accepted' || (c.status === 'dropped' && c.credit === false)) ? r.bonus : 0;
};
const bonusLines = (P, now) => P.cases.filter(c => c.sent).flatMap(c => {
  const r = rulesOf(P, c, now), w = owed(P, c, r); if (w == null) return [];
  const d = w - net(P, c.id); if (!d) return [];
  return [{ case: c.id, amount: d, text: d > 0 ? `Signed case bonus, ${c.id}, ${c.state}` : `Credit for ${c.waived ? 'disputed' : c.status} case ${c.id}` }];
});
/** Rule 24: signed cases, plus declined ones that meet the criteria. */
export const countsForGoal = c => !c.nocount && !!c.sent && (c.forced || (c.status === 'declined' ? !!c.signed || meets(c) : !!c.signed && c.status !== 'removed' && !(c.status === 'dropped' && c.credit === true)));
const goalDate = c => c.signed || c.decided;
const planTotal = t => sum(Object.values(t.plan), x => x);
const extAll = t => Math.floor(planTotal(t) * t.extPct + 1e-9);
const extUsed = (P, now) => sum(P.cases, c => (c.exts || []).filter(x => monthOf(ms(x.at)) === monthOf(now)).length);
const learn = P => { const w = {}; P.cases.forEach(c => c.status === 'declined' && (w[c.reason] = (w[c.reason] || 0) + 1)); return Object.entries(w).filter(([k, n]) => n >= 3 && k !== 'Other' && !P.proposals.some(p => p.reason === k)).map(([reason, n]) => ({ reason, n })) };
const spendBy = days => { const by = {}; days.forEach(d => ['meta', 'google'].forEach(p => Object.entries(d[p] || {}).forEach(([s, a]) => by[s] = (by[s] || 0) + a))); return by };
const alerts = (P, t) => { const b = spendBy(P.spend); return Object.keys(b).map(s => { const n = P.cases.filter(c => c.signed && c.state === s).length, q = t.quote[s] || 0, v = n ? b[s] / n : b[s]; return { s, n, q, v, x: v - q } }).filter(o => o.q && o.x > o.q * t.over).sort((a, b) => b.x - a.x) };
const buildReport = (P, m, t) => {
  const ini = d => d && monthOf(ms(d)) === m, by = spendBy(P.spend.filter(d => d.id.slice(0, 7) === m)), n = f => P.cases.filter(c => ini(c.decided) && f(c)).length, sg = P.cases.filter(c => ini(c.signed));
  return { id: m, signed: sg.length, accepted: n(c => c.status === 'accepted'), declined: n(c => c.status === 'declined'), dropped: n(c => /dropped|removed/.test(c.status)), spend: sum(Object.values(by), x => x), states: [...new Set([...Object.keys(t.plan), ...Object.keys(by)])].sort().map(s => ({ s, n: sg.filter(c => c.state === s).length, a: by[s] || 0, q: t.quote[s] || 0 })) };
};
const nextInvoice = (P, now) => { const p = (P.prefix || 'CL') + '-' + dayOf(now).slice(2).replace(/-/g, ''); return p + (1 + Math.max(0, ...P.invoices.filter(i => i.id.startsWith(p)).map(i => +i.id.slice(p.length) || 0))) };
const FEE = 'Monthly fee: call center, marketing agency, creative and tools';

export const emptyProgram = (o = {}) => ({ provider: 'Conexión Legal', buyer: 'Orange Nebula', prefix: 'CL', versions: [], cases: [], firms: [], disputes: [], invoices: [], spend: [], campaigns: [], reports: [], proposals: [], emails: [], ...o });

/* ---------- the desk ---------- */
/**
 * state: { mode: 'demo' | 'live', offset, programs: { id: program } }
 * actor: { role, program, firm? }
 */
export function createDesk({ state, clock = () => Date.now(), seed }) {
  let S = state;
  const now = () => clock() + (S.offset || 0);
  const program = a => S.programs[a.program] || no('You do not have access to this program.');
  const who = (P, a) => a.role === 'firm' ? P.firms.find(f => f.id === a.firm)?.name || 'Firm' : ROLES[a.role].name;
  const log = (c, at, name, text, vis = 'all') => c.log.push({ at: iso(at), who: name, text, vis });
  /** perm: only people with that permission see the email. priv: between Rafi and the firms only. */
  const mail = (P, at, to, subject, text, o = {}) => P.emails.push({ id: 'm' + (P.emails.length + 1), at: iso(at), to, from: to.startsWith('firm:') ? P.buyer : P.provider, subject, text, ...o });

  function tick() {
    const t = now();
    for (const P of Object.values(S.programs)) {
      for (const c of P.cases) {
        if (!/^(review|hold)$/.test(c.status) || paused(c)) continue;
        const r = rulesOf(P, c, t), end = deadline(c, r); if (end > t) continue;
        const rel = r.timeout === 'release';
        Object.assign(c, { status: rel ? 'declined' : 'accepted', auto: true, decided: iso(end), reason: rel ? 'No answer in time' : '' });
        log(c, end, 'Case desk', 'No answer in time. ' + (rel ? 'Released' : 'Counts as accepted') + ' under the terms');
        mail(P, end, 'buyer', `${c.id} was accepted automatically`, 'The time to answer ended, so the case counts as accepted under the terms.', { case: c.id });
        mail(P, end, 'cl', `${c.id} was accepted automatically`, c.signed ? 'The client did not answer in time. The case is signed.' : 'The client did not answer in time. The case is ready to sign.', { case: c.id });
      }
      const T = terms(P, t), last = k => Math.max(0, ...P.invoices.filter(i => i.kind === k).map(i => ms(i.at)));
      const draft = P.invoices.find(i => i.kind === 'bonus' && i.status === 'draft'), lines = bonusLines(P, t);
      if (draft) { draft.lines = lines; draft.total = sum(lines, l => l.amount); if (!lines.length) P.invoices.splice(P.invoices.indexOf(draft), 1) }
      else if (lines.length && last('bonus') && t - last('bonus') >= T.billEvery * DAY) newInvoice(P, 'bonus', t, 'Case desk');
      const lf = last('fee'); if (lf && T.monthlyFee) { const d = new Date(wall(lf)); d.setUTCMonth(d.getUTCMonth() + 1); if (t >= unwall(+d) && !P.invoices.some(i => i.kind === 'fee' && i.status === 'draft')) newInvoice(P, 'fee', t, 'Case desk') }
      const pm = monthOf(dayAt(t, +dayOf(t).slice(8), 12)); if (P.spend.some(d => d.id.startsWith(pm)) && !P.reports.some(r => r.id === pm)) P.reports.push({ ...buildReport(P, pm, T), status: 'draft' });
    }
  }
  function newInvoice(P, kind, t, by) {
    const T = terms(P, t), lines = kind === 'fee' ? [{ text: FEE, amount: T.monthlyFee }] : bonusLines(P, t), id = nextInvoice(P, t);
    P.invoices.push({ id, kind, title: kind === 'fee' ? 'Monthly fee' : 'Signed case bonuses', at: iso(t), date: dayOf(t), due: dayOf(t), status: 'draft', lines, total: sum(lines, l => l.amount), log: [{ at: iso(t), who: by, text: 'Draft prepared' }] });
    return id;
  }

  /* Each action: [permission, function]. x = { P, T, a: actor, me: name, c: case, r: its rules, v: input, t: now, id } */
  const CASE = (perm, f) => [perm, f, true];
  const need = (s, m) => String(s ?? '').trim() || no(m);
  const signable = x => x.c.status === 'accepted' || (/^(review|hold)$/.test(x.c.status) && x.c.quality >= x.r.signStars);
  const canUndo = (P, c, r, t) => c.status === 'accepted' && !c.auto && !billedLines(P, c.id).length && t < dueAt(c, r, 0);
  const markSigned = x => { x.c.signed = iso(x.t); x.c.stage = ''; log(x.c, x.t, x.me, 'Signed') };
  const offer = x => {
    const { P, T, c, t, me, v } = x, g = rate(c, T.cut, t); c.ko = g.ko;
    if (g.ko.length) no('Not sent. ' + g.ko[0] + '. Cases like this are not offered.');
    if (c.quality < T.minStars) no(`Not sent. Cases below ${T.minStars} stars are not offered.`);
    if (v.signed && c.quality < T.signStars) no(`Below ${T.signStars} stars, the case is signed after the client accepts.`);
    Object.assign(c, { status: 'review', sent: iso(t), rules: Object.fromEntries(FROZEN.map(k => [k, clone(T[k])])) });
    if (v.signed) c.signed = iso(t);
    log(c, t, me, v.signed ? 'Signed on the first call and offered' : 'Case offered, ready to sign');
    mail(P, t, 'buyer', `NEW LEAD OFFERED: ${c.type}, ${c.state}`, `${c.injuries || 'Injury in the intake'}. ${c.liability || ''}\n${c.quality} of 5 stars. ${c.signed ? 'Already signed.' : 'Ready to sign.'}`, { case: c.id, button: 'Open intake', due: iso(dueAt(c, c.rules)) });
  };
  const A = {
    capture: ['capture', x => {
      const { P, T, a, me, v, t } = x;
      const id = String(v.id || '').trim() || 'S-' + (1 + Math.max(1000, ...P.cases.map(c => +/^S-(\d+)$/.exec(c.id)?.[1] || 0)));
      if (!/^[A-Za-z0-9-]+$/.test(id)) no('Use only letters, numbers and dashes in the case number.');
      if (P.cases.some(c => c.id === id)) no('That case number is already here.');
      need(v.state, 'Choose the state.'); need(v.summary, 'Describe the accident.'); need(v.incident, 'Add the incident date.');
      if (!TYPES.includes(v.type)) no('Choose the type.');
      for (const k in FACT) if (!FACT[k][1].includes(v.facts?.[k])) no('Answer: ' + FACT[k][0] + '.');
      const c = { id, status: 'draft', by: a.role, at: iso(t), language: 'Spanish', campaign: '', injuries: '', body: '', treatment: '', liability: '', insurance: '', tz: TZS[v.state] || 'America/Chicago', contact: { name: '', phone: '' }, sms: { consent: false, optOut: false, replies: [] }, evidence: {}, photos: [], retainers: [], exts: [], msgs: [], log: [], signed: null, stage: '' };
      for (const k of ['state', 'type', 'summary', 'incident', 'facts', 'evidence', 'injuries', 'body', 'treatment', 'liability', 'insurance', 'campaign', 'tz', 'contact']) if (v[k]) c[k] = clone(v[k]);
      c.sms.consent = !!v.consent;
      const g = rate(c, T.cut, t); c.ko = g.ko; c.quality = g.ko.length ? 1 : +(v.quality || g.n);
      if (!(c.quality >= 1 && c.quality <= 5 && Number.isInteger(c.quality * 2))) no('The rating goes from 1 to 5 in half steps.');
      if (c.quality > g.n) c.over = need(v.over, `Say why it deserves more than ${g.n} stars.`);
      log(c, t, me, 'Intake recorded' + (c.over ? '. Rated above the facts: ' + c.over : ''), 'cl');
      if (v.send) { if (!can(a.role, 'send')) no('Your role cannot send cases. Fernanda sends them.'); offer({ ...x, c }) }
      P.cases.push(c); return { id, msg: id + (v.send ? ' sent.' : ' saved. It still has to be sent.') };
    }],
    send: CASE('send', x => { if (x.c.status !== 'draft') no('This case was already sent.'); offer(x); return x.c.id + ' sent.' }),
    importCase: ['import', x => { const { v, ...y } = x; const g = v.zoho == null ? undefined : fromZoho(v.zoho); const f = rate(v, x.T.cut, x.t).n; return A.capture[1]({ ...y, v: { ...v, send: false, quality: g, over: g > f ? 'Rating brought from Zoho' : '' } }) }],
    discard: CASE('send', ({ P, c }) => { if (c.status !== 'draft') no('Only a case that was not sent can be deleted.'); P.cases.splice(P.cases.indexOf(c), 1); return c.id + ' deleted.' }),

    accept: CASE('decide', ({ P, c, t, me }) => {
      if (c.released) no('This case is no longer available.');
      if (!/^(review|hold|declined)$/.test(c.status)) no('This case already has an answer.');
      const ch = c.status === 'declined'; Object.assign(c, { status: 'accepted', auto: false, decided: iso(t), reason: '', note: '' });
      log(c, t, me, ch ? 'Changed from declined to accepted' : 'Accepted');
      mail(P, t, 'cl', `${c.id} was accepted`, c.signed ? 'The case was already signed.' : 'Call the person now. The client accepts that we sign it.', { case: c.id });
      return c.id + ' accepted.';
    }),
    decline: CASE('decide', ({ P, c, r, t, me, v }) => {
      if (c.status === 'accepted') { if (!canUndo(P, c, r, t)) no('The time to change this answer has ended.') }
      else if (!/^(review|hold)$/.test(c.status)) no('This case already has an answer.');
      if (!WHY.includes(v.reason)) no('Choose a reason.');
      if (v.reason === 'Other') need(v.note, 'Write the details when the reason is Other.');
      const ch = c.status === 'accepted'; Object.assign(c, { status: 'declined', auto: false, decided: iso(t), reason: v.reason, note: v.note || '', firm: '' });
      log(c, t, me, (ch ? 'Changed from accepted to declined: ' : 'Declined: ') + v.reason + (v.note ? '. ' + v.note : ''));
      mail(P, t, 'cl', `${c.id} was declined`, v.reason + (c.signed ? '. It is signed: offer it to another attorney.' : '.'), { case: c.id });
      return c.id + ' declined.';
    }),
    review: CASE('decide', ({ P, c, t, me, v }) => {
      if (c.hold) no('Needs review can be used once per case.');
      if (c.status !== 'review') no('This case already has an answer.');
      if (!HOLD.includes(v.reason)) no('Choose what is pending.'); need(v.note, 'Write the details.');
      const mine = MINE.includes(v.reason);
      c.status = 'hold'; c.hold = { at: iso(t), since: iso(t), used: 0, all: !c.signed, ball: mine ? 'buyer' : 'cl', reason: v.reason, note: v.note, answered: false };
      log(c, t, me, 'Needs review: ' + v.reason + '. ' + v.note);
      if (!mine) mail(P, t, 'cl', `${c.id} needs an answer from us`, v.reason + '. ' + v.note, { case: c.id });
      return c.id + ' marked as needs review.';
    }),
    ask: CASE('ask', ({ P, a, c, r, t, me, v }) => {
      need(v.text, 'Write the message.'); if (c.status === 'draft') no('The case was not sent yet.');
      const ours = ROLES[a.role].side === 'cl';
      if (!ours && c.status === 'review') no('Use Needs review to ask about a new case.');
      if (c.status === 'hold' && ours === paused(c)) { const used = usedAt(c, r, t); Object.assign(c.hold, { used, since: iso(t), ball: ours ? 'buyer' : 'cl', answered: ours }) }
      log(c, t, me, v.text); mail(P, t, ours ? 'buyer' : 'cl', `${c.id}: ${ours ? 'answer from Conexión Legal' : 'question from the client'}`, v.text, { case: c.id });
      return 'Message added.';
    }),
    note: CASE('note', ({ c, t, me, v }) => { log(c, t, me, need(v.text, 'Write the note.'), 'cl'); return 'Internal note saved.' }),
    extend: CASE('decide', ({ P, T, c, r, t, me }) => {
      if (!/^(review|hold)$/.test(c.status)) no('This case already has an answer.');
      if (paused(c)) no('Your clock is paused. There is nothing to extend.');
      if (extUsed(P, t) >= extAll(T)) no('There are no extensions left this month.');
      c.exts.push({ at: iso(t), phase: c.status }); log(c, t, me, `Extended ${r.extHours} hours`); return `${c.id} extended ${r.extHours} hours.`;
    }),

    stage: CASE('stage', x => {
      const { c, t, me, v } = x; if (c.signed) no('This case is already signed.');
      if (!/^(review|hold|accepted)$/.test(c.status)) no('This case is closed.'); if (!STG[v.stage]) no('Choose the stage.');
      if (v.stage === 'scheduled' && !(ms(v.signAt) > t)) no('Choose a time in the future.');
      if (v.stage === 'info') need(v.need, 'Write what is missing, in Spanish.');
      Object.assign(c, { stage: v.stage, signAt: v.stage === 'scheduled' ? iso(ms(v.signAt)) : '', need: v.stage === 'info' ? v.need : '' });
      log(c, t, me, STG[v.stage] + (c.need ? ': ' + c.need : '')); if (v.note) log(c, t, me, v.note, 'cl'); return 'Stage saved.';
    }),
    sign: CASE('stage', x => { if (x.c.signed) no('This case is already signed.'); if (!signable(x)) no('The client has to accept this case before it is signed.'); markSigned(x); return x.c.id + ' marked as signed. Upload the retainer when you have it.' }),
    retainer: CASE('stage', x => {
      const { c, t, me, v } = x; need(v.file, 'Choose the file.'); if (!/^(pdf|image)$/.test(v.kind)) no('Use a PDF or a photo.');
      if (!c.signed && !signable(x)) no('The client has to accept this case before it is signed.');
      c.retainers.push({ id: v.file, kind: v.kind, at: iso(t), who: me, doc: v.doc || 'Retainer', with: v.with || 'Not recorded' });
      if (!c.signed) markSigned(x); log(c, t, me, 'Signed retainer uploaded: ' + (v.doc || 'Retainer'), 'cl'); return 'Retainer saved.';
    }),
    nosign: CASE('stage', ({ c, t, me, v }) => { if (c.status !== 'accepted' || c.signed) no('Only an accepted case that is not signed can be closed this way.'); if (!NOSIGN.includes(v.reason)) no('Choose what happened.'); Object.assign(c, { status: 'lost', reason: v.reason, firm: '' }); log(c, t, me, 'Not signed: ' + v.reason); return c.id + ' closed as not signed.' }),
    photo: CASE('capture', ({ c, t, me, v }) => { need(v.file, 'Choose the photo.'); c.photos.push({ id: v.file, at: iso(t), who: me }); c.evidence.photos = true; return 'Photo added.' }),
    unphoto: CASE('stage', ({ c, t, me, v }) => { const i = c.photos.findIndex(p => p.id === v.file); if (i < 0) no('That photo is not here.'); c.photos.splice(i, 1); log(c, t, me, 'Photo deleted', 'cl'); return 'Photo deleted.' }),
    release: CASE('send', ({ c, t, me }) => { if (c.status !== 'declined' || !c.signed) no('Only a signed case that was declined can be offered to someone else.'); if (c.released) no('Already marked.'); c.released = true; log(c, t, me, 'Offered to another attorney', 'cl'); return c.id + ' marked as offered to someone else.' }),

    drop: CASE('drop', ({ P, c, r, t, me, v }) => {
      if (c.status !== 'accepted') no('Only an accepted case can be dropped.'); need(v.text, 'Write what happened.');
      const late = t >= dropAt(c, r); Object.assign(c, { status: 'dropped', credit: null, late, dropped: iso(t), reason: v.text, firmDrop: null });
      log(c, t, me, 'Drop reported' + (late ? ` after ${r.dropHours} hours, no credit` : '') + ': ' + v.text);
      mail(P, t, 'cl', `${c.id}: drop reported`, v.text + (late ? ' It was reported after the credit window, so the bonus stays.' : ''), { case: c.id }); return c.id + ' reported as dropped.';
    }),
    recover: CASE('recover', ({ c, r, t, me, v }) => {
      if (c.status !== 'dropped' || c.credit != null) no('There is no open drop on this case.'); if (c.removal?.status === 'pending') no('Already waiting for approval.'); need(v.text, 'Write what was done.');
      if (v.back) { Object.assign(c, { status: 'accepted', credit: null, late: false, reason: '' }); log(c, t, me, 'Recovered: ' + v.text); return 'The case stays accepted.' }
      if (c.late) { c.credit = false; log(c, t, me, `Drop confirmed. No credit, it was reported after ${r.dropHours} hours`); log(c, t, me, v.text, 'cl'); return 'Drop closed with no credit.' }
      c.removal = { status: 'pending', kind: 'drop', by: me, reason: 'Drop not recovered. ' + v.text, at: iso(t) }; return 'Sent to Alex or Patrick for approval.';
    }),
    askRemove: CASE('askrm', ({ c, t, me, v }) => { if (c.status !== 'accepted') no('Only an accepted case can be removed.'); if (c.removal?.status === 'pending') no('Already waiting for approval.'); c.removal = { status: 'pending', kind: 'remove', by: me, reason: need(v.text, 'Write the reason.'), at: iso(t) }; log(c, t, me, 'Removal requested: ' + v.text, 'cl'); return 'Removal requested.' }),
    answerRemove: CASE('okrm', ({ P, c, t, me, v }) => {
      if (c.removal?.status !== 'pending') no('There is nothing to approve.'); const m = c.removal, drop = m.kind === 'drop'; Object.assign(m, { status: v.yes ? 'approved' : 'rejected', ok: me, closed: iso(t) });
      if (!v.yes) { if (drop) { Object.assign(c, { status: 'accepted', credit: null, reason: '' }); log(c, t, me, 'The case stays accepted') } else log(c, t, me, 'Removal rejected', 'cl'); return c.id + ' stays accepted.' }
      if (drop) c.credit = true; else Object.assign(c, { status: 'removed', reason: m.reason, firm: '' });
      log(c, t, me, drop ? 'Drop confirmed' : 'Removed: ' + m.reason); mail(P, t, 'buyer', `${c.id}: ${drop ? 'drop confirmed' : 'removed'}`, drop ? 'The bonus is credited if it was already billed.' : m.reason, { case: c.id }); return c.id + (drop ? ' drop confirmed.' : ' removed.');
    }),

    addFirm: ['firms', ({ P, v }) => { const name = need(v.name, 'Write the name.'), id = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); if (!id || P.firms.some(f => f.id === id)) no('That firm is already here.'); P.firms.push({ id, name, states: need(v.states, 'Write the states.'), email: v.email || '' }); return name + ' added.' }],
    assign: CASE('assign', ({ P, c, t, me, v }) => {
      if (c.status !== 'accepted') no('Only accepted cases go to a firm.'); const f = P.firms.find(f => f.id === v.firm); if (v.firm && !f) no('That firm does not exist.'); if ((c.firm || '') === (v.firm || '')) return 'Nothing changed.';
      c.firm = v.firm || ''; if (f) c.firmDrop = null; log(c, t, me, f ? 'Assigned to ' + f.name : 'Firm removed', 'buyer'); if (f) mail(P, t, 'firm:' + f.id, `New case for you: ${c.id}`, `${c.type} in ${c.state}. Open it to see the details.`, { case: c.id, priv: true, button: 'Open case' }); return f ? `${c.id} assigned to ${f.name}.` : c.id + ' has no firm.';
    }),
    firmDrop: CASE('own', ({ P, c, r, t, me, v }) => {
      if (!c.signed) no('Only a signed case can be dropped.'); need(v.text, 'Write what happened.'); const late = t >= dropAt(c, r);
      c.firmDrop = { name: me, reason: v.text, at: iso(t), late }; c.firm = ''; log(c, t, me, 'Dropped by the firm: ' + v.text, 'buyer');
      mail(P, t, 'buyer', `${c.id} was dropped by ${me}`, v.text + (late ? ' The credit window has ended.' : ''), { case: c.id, priv: true }); return c.id + ' was dropped.';
    }),
    message: ['live|own', ({ P, a, c, t, me, v }) => {
      const firm = a.role === 'firm'; if (!firm && !can(a.role, 'assign')) no('Your role cannot do this.'); if (!c.firm) no('This case has no firm.');
      c.msgs.push({ firm: c.firm, at: iso(t), who: me, text: need(v.text, 'Write the message.'), mine: firm }); mail(P, t, firm ? 'buyer' : 'firm:' + c.firm, `Message about ${c.id}`, v.text, { case: c.id, priv: true }); return 'Message sent.';
    }, true],

    dispute: CASE('dispute', ({ P, a, c, t, me, v }) => {
      if (c.status === 'draft') no('The case was not sent yet.'); if (openDispute(P, c.id)) no(c.id + ' already has an open dispute.'); if (!DTYPES.includes(v.type)) no('Choose what it is about.');
      const d = { id: 'D-' + (P.disputes.length + 1), case: c.id, type: v.type, text: need(v.text, 'Write what happened.'), by: me, role: a.role, side: ROLES[a.role].side, at: iso(t), status: 'open' }; P.disputes.push(d);
      mail(P, t, d.side === 'cl' ? 'buyer' : 'cl', `Dispute opened on ${c.id}`, v.text, { case: c.id, perm: 'dispute' }); return { id: d.id, msg: 'Dispute opened.' };
    }),
    answerDispute: ['dispute', ({ P, a, id, t, me, v }) => {
      const d = P.disputes.find(d => d.id === id) || no('That dispute does not exist.'), c = P.cases.find(c => c.id === d.case); if (d.status !== 'open') no('This dispute is closed.');
      if (d.side === ROLES[a.role].side) no('The other side answers this dispute.'); if (!['credit', 'nocount', 'keep', 'forced'].includes(v.outcome)) no('Choose a decision.');
      if (v.outcome === 'forced' && d.side !== 'cl') no('That decision is only for disputes opened by Conexión Legal.'); need(v.text, 'Explain the decision.');
      Object.assign(d, { status: 'closed', outcome: v.outcome, answer: v.text, answeredBy: me, closed: iso(t) });
      if (v.outcome !== 'keep') { const f = v.outcome === 'forced'; Object.assign(c, { waived: !f, nocount: v.outcome === 'nocount', forced: f }) }
      log(c, t, me, 'Dispute closed: ' + OUTCOME[v.outcome].toLowerCase(), 'dispute'); mail(P, t, d.side, `Dispute on ${c.id}: ${OUTCOME[v.outcome].toLowerCase()}`, v.text, { case: c.id, perm: 'dispute' }); return 'Dispute closed.';
    }],
    withdrawDispute: ['dispute', ({ P, a, id, t }) => { const d = P.disputes.find(d => d.id === id) || no('That dispute does not exist.'); if (d.status !== 'open') no('This dispute is closed.'); if (d.role !== a.role) no('Only the person who opened it can withdraw it.'); Object.assign(d, { status: 'closed', outcome: 'withdrawn', closed: iso(t) }); return 'Dispute withdrawn.' }],

    bill: ['bill', ({ P, t, me }) => { if (P.invoices.some(i => i.kind === 'bonus' && i.status === 'draft')) no('There is already a draft. Review it before preparing another.'); if (!bonusLines(P, t).length) no('There is nothing to bill.'); const id = newInvoice(P, 'bonus', t, me); return { id, msg: id + ' prepared as a draft.' } }],
    billFee: ['bill', ({ P, t, me }) => { if (P.invoices.some(i => i.kind === 'fee' && i.status === 'draft')) no('There is already a draft of the monthly fee.'); if (P.invoices.some(i => i.kind === 'fee' && monthOf(ms(i.at)) === monthOf(t))) no('The monthly fee for this month was already prepared.'); const id = newInvoice(P, 'fee', t, me); return { id, msg: id + ' prepared as a draft.' } }],
    invoice: ['money', ({ P, a, id, t, me, v }) => {
      const i = P.invoices.find(i => i.id === id), RULE = { sent: ['bill', 'draft', 'Sent to client'], approved: ['approve', 'sent question', 'Approved'], question: ['approve', 'sent approved', ''], paid: ['bill', 'sent approved question', 'Payment received'] }[v.to];
      if (!i || !RULE || (i.status === 'draft' && !can(a.role, 'bill'))) no('That invoice does not exist.'); if (!can(a.role, RULE[0])) no('Your role cannot do this.'); if (!RULE[1].split(' ').includes(i.status)) no('This invoice cannot change that way.');
      if (v.to === 'question') need(v.text, 'Write what looks wrong.');
      if (v.to === 'sent') { Object.assign(i, { date: dayOf(t), due: dayOf(t), at: iso(t) }); if (i.kind === 'bonus') { i.lines = bonusLines(P, t); i.total = sum(i.lines, l => l.amount) } }
      i.status = v.to; i.log.push({ at: iso(t), who: me, text: RULE[2] || v.text }); mail(P, t, a.role === 'patrick' ? 'buyer' : 'cl', `Invoice ${i.id}: ${v.to === 'question' ? 'question' : RULE[2].toLowerCase()}`, v.text || `${i.title}, $${i.total.toLocaleString('en-US')}`, { perm: 'money' }); return 'Invoice updated.';
    }],
    spend: ['spend', ({ P, t, v }) => { if (!/^\d{4}-\d\d-\d\d$/.test(v.day) || !/^(meta|google)$/.test(v.platform) || !/^[A-Z]{2}$/.test(v.state) || !(+v.amount >= 0) || v.amount === '') no('Check the day, state and amount.'); let d = P.spend.find(d => d.id === v.day); if (!d) P.spend.push(d = { id: v.day, meta: {}, google: {} }); d[v.platform][v.state] = +v.amount; d.synced = iso(t); return 'Spend saved.' }],
    report: ['alerts', ({ P, T, v }) => { if (!/^\d{4}-\d\d$/.test(v.month)) no('Choose a month.'); const o = P.reports.find(r => r.id === v.month); if (o?.status === 'sent') no('That report was already sent.'); const n = { ...buildReport(P, v.month, T), status: 'draft' }; o ? Object.assign(o, n) : P.reports.push(n); return 'Report ready. Review it and send it.' }],
    sendReport: ['alerts', ({ P, id, t }) => { const r = P.reports.find(r => r.id === id); if (!r || r.status === 'sent') no('There is no report to send.'); r.status = 'sent'; r.sent = iso(t); mail(P, t, 'buyer', `Month-end report, ${id}`, `${r.signed} signed cases. $${r.spend.toLocaleString('en-US')} in ad spend.`, { perm: 'money' }); return 'Report sent.' }],
    proposal: ['terms', ({ P, t, me, v }) => { if (P.proposals.some(p => p.reason === v.reason)) no('Already decided.'); if (!learn(P).some(l => l.reason === v.reason)) no('There is no such suggestion.'); P.proposals.push({ reason: v.reason, status: v.yes ? 'approved' : 'rejected', by: me, at: iso(t) }); return v.yes ? 'Approved. The intake now shows this check.' : 'Rejected. Nothing changes.' }],
    terms: ['terms', ({ P, a, t, me, v }) => {
      const o = {}; for (const [k, x] of Object.entries(v.terms || {})) { if (!(k in DEFAULTS)) continue; if (k === 'quote' && !can(a.role, 'alerts')) no('Your role cannot change the quotes.'); if (typeof DEFAULTS[k] === 'number' && !(Number.isFinite(+x) && +x >= 0 && x !== '')) no('Check the numbers.'); o[k] = typeof DEFAULTS[k] === 'number' ? +x : clone(x) }
      const from = v.from && v.from > dayOf(t) ? unwall(ms(v.from + 'T00:00Z')) : t; P.versions.push({ from: iso(from), by: me, at: iso(t), terms: o }); P.versions.sort((x, y) => ms(x.from) - ms(y.from)); return from > t ? 'Saved. It applies from that day.' : 'Terms saved. Cases already offered keep their rules.';
    }],
  };

  function find(P, a, id) {
    const c = P.cases.find(c => c.id === id);
    if (!c || !sees(a, c)) no('Case not found.'); return c;
  }
  const sees = (a, c) => a.role === 'firm' ? !!a.firm && c.firm === a.firm && c.status === 'accepted' : a.role === 'agent' ? c.by === 'agent' : ROLES[a.role].side === 'buyer' ? c.status !== 'draft' : ROLES[a.role].side === 'cl';

  function act(actor, name, id, v = {}) {
    if (name === 'reset') { if (!can(actor.role, 'reset')) no('Only Patrick can reset the demo.'); if (S.mode !== 'demo' || !seed) no('This is not the demo. Nothing was changed.'); S = seed(clock()); return { msg: 'The demo is back to the start.' } }
    if (name === 'advance') { if (S.mode !== 'demo') no('Time only moves by hand in the demo.'); if (!(v.hours > 0 && v.hours <= 24 * 31)) no('Choose how far to move.'); S.offset = (S.offset || 0) + v.hours * H; tick(); return { msg: 'The clock moved forward.' } }
    const d = Object.hasOwn(A, name) ? A[name] : no('Unknown action.');
    if (!d[0].split('|').some(p => can(actor.role, p))) no('Your role cannot do this.');
    tick(); // deadlines are checked again before every change
    const back = clone(S);
    try {
      const P = program(actor), t = now(), c = d[2] ? find(P, actor, id) : null;
      const out = d[1]({ P, T: terms(P, t), a: actor, me: who(P, actor), c, r: c && rulesOf(P, c, t), v, t, id });
      tick(); return typeof out === 'string' ? { msg: out } : out;
    } catch (e) { S = back; throw e }
  }

  /** Only what this person may read. Everything else is absent, not hidden. */
  function view(actor) {
    tick();
    const P = program(actor), t = now(), T = terms(P, t), role = actor.role, side = ROLES[role].side, yes = p => can(role, p);
    const base = { now: t, offset: S.offset || 0, mode: S.mode, role, side, buyer: P.buyer, me: who(P, actor) };
    const emails = P.emails.filter(m => side === 'cl' ? !m.priv : side === 'buyer' ? m.to === 'buyer' : m.to === 'firm:' + actor.firm).filter(m => yes('emails') && (!m.perm || yes(m.perm)));
    const pick = (c, ks) => Object.fromEntries(ks.filter(k => c[k] !== undefined).map(k => [k, c[k]]));
    const FILE = ['id', 'status', 'state', 'type', 'summary', 'liability', 'injuries', 'body', 'treatment', 'insurance', 'facts', 'evidence', 'incident', 'language', 'signed', 'stage', 'signAt', 'photos'];
    const mine = P.cases.filter(c => sees(actor, c));
    if (side === 'firm') return clone({ ...base, emails, cases: mine.map(c => { const r = rulesOf(P, c, t); return { ...pick(c, FILE), contact: c.contact, retainers: c.retainers.map(({ id, kind, at, doc, with: w }) => ({ id, kind, at, doc, with: w })), msgs: c.msgs.filter(m => m.firm === actor.firm), x: { dropAt: dropAt(c, r), late: t >= dropAt(c, r) } } }) });

    const cases = mine.map(c => {
      const r = rulesOf(P, c, t), op = /^(review|hold)$/.test(c.status), pz = paused(c);
      const o = { ...pick(c, [...FILE, 'quality', 'sent', 'decided', 'auto', 'reason', 'note', 'need', 'hold', 'exts', 'dropped', 'late', 'credit', 'ko']), log: c.log.filter(l => l.vis === 'all' || l.vis === side || (l.vis === 'dispute' && yes('dispute'))) };
      o.x = { why: rate(c, r.cut, c.sent ? ms(c.sent) : t), paused: pz, left: op ? (c.status === 'hold' ? holdLeft(c, r, t) : deadline(c, r) - t) : 0, due: op ? deadline(c, r) : 0, dropAt: c.sent ? dropAt(c, r) : 0, late: c.sent ? t >= dropAt(c, r) : false, undo: canUndo(P, c, r, t) ? dueAt(c, r, 0) : 0 };
      if (yes('dispute')) { o.x.disp = openDispute(P, c.id); Object.assign(o, pick(c, ['waived', 'nocount', 'forced'])) }
      if (yes('money')) o.x.invoice = billedLines(P, c.id).filter(l => l.amount > 0).pop()?.invoice || '';
      const accepted = /^(accepted|dropped)$/.test(c.status);
      if (side === 'cl') Object.assign(o, pick(c, ['by', 'over', 'contact', 'sms', 'tz', 'campaign', 'removal', 'released', 'retainers']));
      else { o.retainers = accepted ? c.retainers : c.retainers.length ? [{ locked: true }] : []; if (accepted) o.contact = c.contact; if (c.released) { o.gone = true; o.photos = []; o.retainers = [] } Object.assign(o, pick(c, ['firmDrop', 'msgs'])) }
      if (yes('assign') || yes('firms')) o.firm = c.firm || '';
      return o;
    });
    const tt = { ...T }; delete tt.cut; if (!yes('money')) for (const k of ['bonus', 'monthlyFee', 'billTo']) delete tt[k]; if (!yes('alerts')) delete tt.over; if (!yes('alerts') && role !== 'rafi') delete tt.quote; if (yes('terms') || side === 'cl') tt.cut = T.cut;
    const days = Math.max(1, Math.ceil((t - (T.start ? unwall(ms(T.start + 'T00:00Z')) : t)) / DAY)), due = planTotal(T) * days / 30.4, count = P.cases.filter(countsForGoal);
    const out = { ...base, terms: tt, cases, emails, ext: { all: extAll(T), used: extUsed(P, t) }, goal: { pct: due ? Math.round(count.length / due * 100) : 0, count: count.length, due, dates: count.map(goalDate) } };
    if (role === 'agent') { delete out.goal; delete out.ext; return clone(out) }
    if (yes('assign') || yes('firms')) out.firms = P.firms;
    if (yes('dispute')) out.disputes = P.disputes;
    if (yes('money')) { out.invoices = P.invoices.filter(i => i.status !== 'draft' || yes('bill')); out.toBill = { lines: bonusLines(P, t) } }
    if (yes('ads')) { out.spend = P.spend; out.campaigns = P.campaigns.map(c => ({ ...c, ...(parseCampaign(c.name) || { bad: true }), signed: P.cases.filter(x => x.signed && x.campaign === c.name).length })) }
    if (yes('ads') || yes('total')) { out.days = P.spend.map(d => ({ id: d.id, total: sum(Object.values(d.meta), x => x) + sum(Object.values(d.google), x => x) })); out.reports = P.reports.filter(r => r.status === 'sent' || yes('alerts')).map(r => ({ ...r, states: r.states.map(s => yes('alerts') || yes('total') ? s : { s: s.s, n: s.n, a: s.a }) })) }
    if (yes('alerts')) out.alerts = alerts(P, T);
    if (side === 'cl') { out.suggestions = learn(P); out.proposals = P.proposals }
    if (yes('terms')) out.versions = P.versions.map(({ from, by, at, terms }) => ({ from, by, at, keys: Object.keys(terms).filter(k => k !== 'quote' || yes('alerts')) }));
    return clone(out);
  }
  /** A file opens only if the person can see a case that contains it. */
  const mayOpen = (actor, file) => view(actor).cases.some(c => [...(c.photos || []), ...(c.retainers || [])].some(f => f.id === file));
  tick();
  return { act, view, tick, mayOpen, now, dump: () => clone(S) };
}
