// src/lib/tenure.ts — tempo de casa / aniversário de empresa dos colaboradores
// Datas vêm do Prisma como ISO (ex: "2023-03-15T00:00:00.000Z"). Usamos só a parte
// YYYY-MM-DD para evitar que o fuso desloque o dia.

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export interface YMD { y: number; m: number; d: number } // m = 1..12

export function parseYMD(iso: string | null | undefined): YMD | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  return { y: +match[1], m: +match[2], d: +match[3] };
}

const cmp = (a: YMD, b: YMD) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);

export function todayYMD(now = new Date()): YMD {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

export interface Tenure {
  years: number;
  months: number;
  totalMonths: number;
  label: string;      // "2 anos e 3 meses"
  short: string;      // "2a 3m"
}

/** Tempo de casa entre a entrada e hoje (ou a data de saída, se já passou). */
export function getTenure(startIso: string | null | undefined, endIso?: string | null, now = new Date()): Tenure | null {
  const start = parseYMD(startIso);
  if (!start) return null;
  const today = todayYMD(now);
  const endP = parseYMD(endIso);
  const end = endP && cmp(endP, today) < 0 ? endP : today;
  if (cmp(end, start) < 0) return { years: 0, months: 0, totalMonths: 0, label: 'Ainda não iniciou', short: '—' };

  let totalMonths = (end.y - start.y) * 12 + (end.m - start.m);
  if (end.d < start.d) totalMonths -= 1;
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ano${years > 1 ? 's' : ''}`);
  if (months > 0) parts.push(`${months} ${months > 1 ? 'meses' : 'mês'}`);
  const label = parts.length ? parts.join(' e ') : 'Menos de 1 mês';
  const short = years > 0 ? `${years}a${months ? ` ${months}m` : ''}` : `${months}m`;

  return { years, months, totalMonths, label, short };
}

export interface Anniversary {
  day: number;
  month: number;      // 1..12
  yearsCompleting: number;
  isToday: boolean;
  passed: boolean;    // já passou neste ano
}

/** Aniversário de empresa no ano corrente, se a pessoa completa >= 1 ano neste mês. */
export function getAnniversaryInMonth(startIso: string | null | undefined, month: number, now = new Date()): Anniversary | null {
  const start = parseYMD(startIso);
  if (!start || start.m !== month) return null;
  const today = todayYMD(now);
  const yearsCompleting = today.y - start.y;
  if (yearsCompleting < 1) return null;
  const isToday = today.m === start.m && today.d === start.d;
  const passed = today.m > start.m || (today.m === start.m && today.d > start.d);
  return { day: start.d, month: start.m, yearsCompleting, isToday, passed };
}
