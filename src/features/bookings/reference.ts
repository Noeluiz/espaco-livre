export function reservationReference(id: string) {
  const suffix = id.slice(-12).toUpperCase();
  return (
    'EL-' +
    suffix.slice(0, 4) +
    '-' +
    suffix.slice(4, 8) +
    '-' +
    suffix.slice(8)
  );
}

export function referenceSuffix(value: string) {
  const parts = /^EL-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/iu.exec(
    value.trim(),
  );
  return parts ? parts.slice(1).join('').toLowerCase() : null;
}
