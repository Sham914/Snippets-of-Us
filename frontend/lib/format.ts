/** "Uploaded by Shamil at 10/12/26, 09:30 AM" */
export function uploadLabel(name: string, iso: string) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const min = String(d.getMinutes()).padStart(2, '0');
  return `Uploaded by ${name} at ${dd}/${mm}/${yy}, ${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

const day = (s: string) => new Date(`${s}T00:00:00`);

export function formatDates(start: string, end: string | null) {
  const a = day(start);
  if (!end || end === start) return a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const b = day(end);
  const sameYear = a.getFullYear() === b.getFullYear();
  const left = a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
  const right = b.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${left} – ${right}`;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}
