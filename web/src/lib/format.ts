const fmt = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/** Muestra una fecha ISO en UTC de forma legible; el valor exacto va en el atributo dateTime. */
export function formatUtc(iso: string): string {
  return `${fmt.format(new Date(iso))} UTC`;
}
