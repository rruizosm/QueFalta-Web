// Las páginas de folletos son estáticas y se compilan una vez por semana: al
// abrirlas se esconden los folletos caducados y se marcan como vigentes los que
// ya han empezado.
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
let range = null;
for (const card of document.querySelectorAll('[data-fl-until]')) {
  const { flFrom, flUntil, flRange } = card.dataset;
  // Sin fecha (vacía) es el folleto que la cadena tenga puesto en cada momento.
  card.hidden = !!flUntil && flUntil < today;
  const current = flFrom <= today && !card.hidden;
  card.classList.toggle('is-current', current);
  if (current) range ??= flRange;
}
// Un grupo sin folletos vigentes no deja el título suelto.
for (const group of document.querySelectorAll('[data-fl-group]')) {
  group.hidden = !group.querySelector('[data-fl-until]:not([hidden])');
}
// Aviso de «ahora mismo no hay folletos», para cuando han caducado todos.
const empty = document.querySelector('[data-fl-empty]');
if (empty) empty.hidden = !!document.querySelector('[data-fl-until]:not([hidden])');
// Fechas de la cabecera: las del primer folleto vigente.
const lead = document.querySelector('[data-fl-lead]');
if (lead) {
  lead.hidden = !range;
  if (range) lead.querySelector('strong').textContent = range.charAt(0).toLowerCase() + range.slice(1);
}
