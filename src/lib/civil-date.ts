export function validCalendarDay(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(value) ||
    value < '1900-01-01' ||
    value > '9998-12-31'
  )
    return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

/** An ISO civil day has no time or timezone to convert. */
export function formatCivilDay(iso: string) {
  return iso ? iso.split('-').reverse().join('/') : '';
}

export function parseCivilDay(value: string) {
  const localized = /^(\d{2})\/(\d{2})\/(\d{4})$/u.exec(value.trim());
  const iso = localized
    ? localized[3] + '-' + localized[2] + '-' + localized[1]
    : value.trim();
  return validCalendarDay(iso) ? iso : '';
}
