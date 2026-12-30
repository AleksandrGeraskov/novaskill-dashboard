import * as c from './calc.js';

const $ = (id) => document.getElementById(id);
const num = (n, d = 0) => n.toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
const plural = (n, one, few, many) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};
const state = { month: 'aug', funnel: 'warm', day: 'usual', shifts: 5, managers: 7 };

const DAYS = {
  usual: { name: 'Обычный', contacts: c.MONTHS.aug.warm, text: 'Обычному дню августа' },
  launch: { name: 'День запуска', contacts: c.LAUNCH.avg, text: 'Среднему дню запуска' },
  peak: { name: 'Пик: 690', contacts: c.LAUNCH.peak, text: 'Максимальному пику' },
};

function segment(el, options, key, after) {
  el.replaceChildren(...options.map(([value, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.value = value;
    b.onclick = () => { state[key] = value; after?.(value); render(); };
    return b;
  }));
  return () => { for (const b of el.children) b.setAttribute('aria-pressed', String(b.dataset.value === String(state[key]))); };
}

const row = (label, value, width, soft, shown = num(value)) =>
  `<div class="row${soft ? ' soft' : ''}"><span>${label}</span><div class="track"><i style="width:${width}%"></i></div><b>${shown}</b></div>`;

/* Поток */
function columns(el, field) {
  const max = Math.max(...Object.values(c.MONTHS).map((m) => m[field]));
  el.replaceChildren(...Object.entries(c.MONTHS).map(([id, m]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.month = id;
    b.setAttribute('aria-label', `${m.name}: ${m[field]} в день`);
    b.innerHTML = `<b>${m[field]}</b><i style="height:${m[field] / max * 68}%"></i><span>${m.name}</span>`;
    b.onclick = () => { state.month = id; render(); };
    return b;
  }));
}
const growth = (now, base, isFirst) => isFirst ? 'точка отсчёта' : `+${num((now / base - 1) * 100)}% к июню`;

function renderFlow() {
  const m = c.MONTHS[state.month], j = c.MONTHS.jun, first = state.month === 'jun';
  $('kpis').innerHTML = [
    [num(m.warm), 'новых тёплых контактов в день', growth(m.warm, j.warm, first)],
    [num(m.hot), 'горячих заявок в день', growth(m.hot, j.hot, first)],
    [num(c.perHotLead(m), 1), 'тёплого контакта на одну горячую заявку', ''],
    [`≈${num(c.eveningPerHour(m))}`, 'контактов в час с 18:30 до 22:30', `за вечер около ${num(c.eveningContacts(m))}`],
  ].map(([v, t, s]) => `<div><dt>${t}</dt><dd>${v}</dd>${s ? `<small>${s}</small>` : ''}</div>`).join('');
  document.querySelectorAll('.cols button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.month === state.month)));
  $('launchCap').textContent = `В день запуска контактов в ${num(c.LAUNCH.avg / m.warm, 1)} раза больше, чем в обычный день ${m.gen}`;
  const w = (v) => v / c.LAUNCH.peak * 100;
  $('launchChart').innerHTML = row(`Обычный день ${m.gen}`, m.warm, w(m.warm)) + row('День запуска, в среднем', c.LAUNCH.avg, w(c.LAUNCH.avg), true) + row('Самый большой пик', c.LAUNCH.peak, w(c.LAUNCH.peak), true);
}

/* Воронка */
const STEPS = ['Обратились', 'Начали диалог', 'Сделали заказ или внесли деньги', 'Полностью оплатили за 14 дней'];
const FUNNEL_TEXT = {
  warm: 'Больше всего людей уходит между диалогом и заказом: из 64 начавших разговор заказывают 18.',
  hot: '18 из 100 горячих заявок не доходят даже до диалога. Это самые ценные обращения, их нужно обрабатывать первыми.',
};
function renderFunnel() {
  const f = c.FUNNEL[state.funnel], m = c.MONTHS[state.month];
  $('funnelChart').innerHTML = f.steps.map((v, i) => row(STEPS[i], v, v)).join('');
  const paid = f.steps[3];
  $('funnelText').innerHTML = `<p><b>${paid} из 100</b> ${f.name} доходят до полной оплаты за 14 дней</p><p>${FUNNEL_TEXT[state.funnel]}</p><p>Из одной дневной когорты ${m.gen} ожидается около ${num(m[state.funnel] * paid / 100)} полных оплат в течение 14 дней при той же конверсии. Тёплую и горячую группы не суммируем: их пересечение не задано.</p>`;
}

/* Штат */
const STATUS = { deficit: ['↑', 'Дефицит'], balance: ['✓', 'Баланс'], reserve: ['↓', 'Резерв'] };
function renderStaff() {
  const day = DAYS[state.day], hours = c.workHours(day.contacts), n = state.managers, r = c.load(n, hours), need = c.needOnShift(hours);
  $('mgr').value = n;
  $('mgr').setAttribute('aria-valuetext', `${n} ${plural(n, 'менеджер', 'менеджера', 'менеджеров')}, ${STATUS[r.status][1].toLowerCase()}`);
  $('minus').disabled = n <= 4; $('plus').disabled = n >= 30;
  $('mgrN').textContent = n;
  $('mgrW').textContent = `${plural(n, 'менеджер', 'менеджера', 'менеджеров')} в смене`;
  $('status').className = `status ${r.status}`;
  $('status').innerHTML = `<span aria-hidden="true">${STATUS[r.status][0]}</span>${STATUS[r.status][1]}: ${num(r.perPerson, 1)} ч работы на человека`;
  $('gauge').className = r.status;
  $('gauge').style.width = `${Math.min(r.ratio * 50, 100)}%`;
  const gap = `${day.text} нужно ${num(hours)} ${plural(Math.round(hours), 'час', 'часа', 'часов')} работы и ${need} ${plural(need, 'человек', 'человека', 'человек')} в смене.`;
  const tail = r.status === 'deficit' ? ` Не хватает ${need - n}.` : n > need ? ` Запас: ${n - need}.` : '';
  $('loadText').textContent = `${gap}${tail} Такая смена закрывает до ${num(c.capacity(n))} контактов в день.`;
  const base = c.baseStaff(n, Number(state.shifts));
  $('base').textContent = base;
  $('full').textContent = c.withReserve(base);
}

/* Рекомендация */
function openRec(open) {
  $('recMore').hidden = !open;
  $('recToggle').textContent = open ? 'Скрыть план перехода' : 'Показать план перехода';
  for (const id of ['recToggle', 'showRec']) $(id).setAttribute('aria-expanded', String(open));
}
$('showRec').onclick = () => { openRec(true); $('rec').scrollIntoView(); $('rec').focus({ preventScroll: true }); };
$('recToggle').onclick = () => openRec($('recMore').hidden);

const setManagers = (n) => { state.managers = Math.min(30, Math.max(4, n)); render(); };
$('mgr').oninput = (e) => setManagers(Number(e.target.value));
$('minus').onclick = () => setManagers(state.managers - 1);
$('plus').onclick = () => setManagers(state.managers + 1);

const marks = [
  segment($('months'), Object.entries(c.MONTHS).map(([id, m]) => [id, m.name]), 'month'),
  segment($('funnelSeg'), [['warm', 'Тёплые контакты'], ['hot', 'Горячие заявки']], 'funnel'),
  segment($('daySeg'), Object.entries(DAYS).map(([id, d]) => [id, d.name]), 'day'),
  segment($('graphSeg'), [[5, '5/2'], [6, '6 смен в неделю']], 'shifts'),
];
columns($('warmChart'), 'warm');
columns($('hotChart'), 'hot');
$('hoursChart').innerHTML = row('Активность подрядчика', c.teamActiveHours(), 100, true, `${num(c.teamActiveHours())} ч`) + row('Нужно полезной работы', c.WORK_HOURS, c.WORK_HOURS / c.teamActiveHours() * 100, false, `${c.WORK_HOURS} ч`);
$('speedStack').innerHTML = '<i class="c1" style="flex:6"></i><i class="c2" style="flex:28"></i><i class="c3" style="flex:66"></i>';

function render() { marks.forEach((f) => f()); renderFlow(); renderFunnel(); renderStaff(); }
render();
