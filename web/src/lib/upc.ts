// Codificación UPC-A: patrones de 7 módulos para los dígitos del lado izquierdo;
// el lado derecho usa el complemento (los 1 y 0 invertidos).
const LEFT = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
];
const right = (d: number) => LEFT[d].replace(/./g, (b) => (b === '1' ? '0' : '1'));

/** Devuelve los 95 módulos (1 = barra) de un UPC-A de 12 dígitos. */
export function upcModules(upc: string): string {
  if (!/^\d{12}$/.test(upc)) throw new Error('UPC inválido');
  const d = upc.split('').map(Number);
  return (
    '101' +
    d.slice(0, 6).map((n) => LEFT[n]).join('') +
    '01010' +
    d.slice(6).map(right).join('') +
    '101'
  );
}
