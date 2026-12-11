const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const radix = BigInt(alphabet.length);
const fullCode = /^EL-(?:[0-9A-HJKMNP-TV-Z]{5}-){4}[0-9A-HJKMNP-TV-Z]{6}$/iu;

export function reservationReference(id: string) {
  let number = BigInt('0x' + id.replaceAll('-', ''));
  let encoded = '';
  for (let index = 0; index < 26; index++) {
    encoded = alphabet[Number(number % radix)] + encoded;
    number /= radix;
  }
  return (
    'EL-' +
    [0, 5, 10, 15, 20]
      .map((start) => encoded.slice(start, start === 20 ? 26 : start + 5))
      .join('-')
  );
}

export function reservationIdFromReference(value: string) {
  const input = value.trim();
  if (!fullCode.test(input)) return null;
  let number = BigInt(0);
  for (const character of input.slice(3).replaceAll('-', '').toUpperCase())
    number = number * radix + BigInt(alphabet.indexOf(character));
  const raw = number.toString(16).padStart(32, '0');
  if (raw.length !== 32) return null;
  return [
    raw.slice(0, 8),
    raw.slice(8, 12),
    raw.slice(12, 16),
    raw.slice(16, 20),
    raw.slice(20),
  ].join('-');
}

export function referenceSuffix(value: string) {
  const parts = /^EL-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/iu.exec(
    value.trim(),
  );
  return parts ? parts.slice(1).join('').toLowerCase() : null;
}
