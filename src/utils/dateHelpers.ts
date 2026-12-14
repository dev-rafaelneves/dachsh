export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isoToLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return toLocalDateKey(d);
}

export function isSameLocalDate(iso: string, dateKey: string): boolean {
  return isoToLocalDateKey(iso) === dateKey;
}

export function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateKey(date);
}

export function formatTimeBr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDateBr(dateKeyOrIso: string): string {
  const d =
    dateKeyOrIso.length === 10
      ? new Date(`${dateKeyOrIso}T12:00:00`)
      : new Date(dateKeyOrIso);
  if (Number.isNaN(d.getTime())) return dateKeyOrIso;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatFullDateBr(dateKeyOrIso: string): string {
  const d =
    dateKeyOrIso.length === 10
      ? new Date(`${dateKeyOrIso}T12:00:00`)
      : new Date(dateKeyOrIso);
  if (Number.isNaN(d.getTime())) return dateKeyOrIso;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDayHeading(dateKey: string, todayKey = toLocalDateKey()): string {
  if (dateKey === todayKey) {
    return `Hoje · ${formatShortDateBr(dateKey)}`;
  }
  if (dateKey === shiftLocalDateKey(todayKey, -1)) {
    return `Ontem · ${formatShortDateBr(dateKey)}`;
  }
  const d = new Date(`${dateKey}T12:00:00`);
  const weekday = d.toLocaleDateString('pt-BR', { weekday: 'short' });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized} · ${formatShortDateBr(dateKey)}`;
}

export function buildIsoForLocalDate(dateKey: string, referenceNow: Date = new Date()): string {
  const todayKey = toLocalDateKey(referenceNow);
  if (dateKey === todayKey) {
    return referenceNow.toISOString();
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = new Date(
    y,
    m - 1,
    d,
    referenceNow.getHours(),
    referenceNow.getMinutes(),
    0,
    0
  );
  return target.toISOString();
}

export function toLocalDatetimeInputValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getGreetingByHour(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}
