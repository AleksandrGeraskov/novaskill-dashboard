// Данные из задания и все расчёты страницы. Без DOM, поэтому проверяется тестами (calc.test.mjs).
export const MONTHS = {
  jun: { name: 'Июнь', gen: 'июня', warm: 92, hot: 9 },
  jul: { name: 'Июль', gen: 'июля', warm: 127, hot: 14 },
  aug: { name: 'Август', gen: 'августа', warm: 176, hot: 18 },
};
export const LAUNCH = { avg: 420, peak: 690, hotPeak: 86 };
export const EVENING = { share: 0.64, hours: 4 };
export const TEAM = { staff: 12, onShift: 9.2, calls: 96, messages: 118, phoneMin: 128, activeHours: 6.2 };
export const FUNNEL = {
  warm: { name: 'тёплых контактов', steps: [100, 64, 18, 7] },
  hot: { name: 'горячих заявок', steps: [100, 82, 61, 43] },
};
export const WORK_HOURS = 48;   // полезной работы в день при текущем потоке
export const NORM = 7;          // полезных часов у менеджера за смену
export const RESERVE = 0.2;     // допущение: в задании процент не задан
export const DAYS = 7;

export const perHotLead = (m) => m.warm / m.hot;
export const eveningContacts = (m) => m.warm * EVENING.share;
export const eveningPerHour = (m) => eveningContacts(m) / EVENING.hours;

// Дни запуска: считаем, что работа растёт пропорционально числу контактов августа.
export const workHours = (contacts) => WORK_HOURS * contacts / MONTHS.aug.warm;
export const needOnShift = (hours) => Math.ceil(hours / NORM - 1e-9);

// Сколько людей в штате, чтобы каждый день выходило onShift человек.
export const baseStaff = (onShift, shiftsPerWeek) => Math.ceil(onShift * DAYS / shiftsPerWeek - 1e-9);
export const withReserve = (staff) => Math.ceil(staff * (1 + RESERVE) - 1e-9);

// Сколько новых контактов в день закрывает смена при той же трудоёмкости, что в августе.
export const capacity = (onShift) => Math.floor(onShift * NORM / WORK_HOURS * MONTHS.aug.warm + 1e-9);

export function load(onShift, hours) {
  const perPerson = hours / onShift;
  const ratio = perPerson / NORM;
  const status = ratio > 1 ? 'deficit' : ratio >= 0.85 ? 'balance' : 'reserve';
  return { perPerson, ratio, status, spare: onShift * NORM - hours };
}
export const teamActiveHours = () => TEAM.onShift * TEAM.activeHours;
