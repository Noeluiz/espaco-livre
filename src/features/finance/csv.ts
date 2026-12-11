function cell(value: string | number) {
  if (typeof value === 'number') return String(value);
  const text = value.replace(/\p{Cc}/gu, ' ');
  // O apóstrofo tipográfico é texto visível, inclusive ao salvar a célula novamente.
  const prefix = /^[\s\p{Cf}]*[=+\-@＝＋－＠]/u.test(text) ? '’' : '';
  return '"' + prefix + text.replaceAll('"', '""') + '"';
}

export function financeCsv(rows: readonly (readonly (string | number)[])[]) {
  return (
    '\ufeff' + rows.map((row) => row.map(cell).join(';')).join('\r\n') + '\r\n'
  );
}
