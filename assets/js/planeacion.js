const stages = [
  {
    title: 'Antes · Ajustar pedidos uno por uno',
    text: 'El programador prueba combinaciones en Excel. Si mueve una referencia a otra línea, vuelve a revisar disponibilidad, fechas y pedidos afectados.',
    note: 'El urgente del lunes requiere la línea 2. La referencia B también puede fabricarse en la línea 3, antes del mantenimiento.',
    next: 'Ver el plan y las alertas',
  },
  {
    title: 'Ahora · El solver muestra dónde falta capacidad',
    text: 'El solver cruza los datos del ERP con las restricciones que el equipo ingresa en Claude y entrega el programa en HTML.',
    note: 'El lunes queda resuelto. Al revisar el resto de la semana, el solver detecta otro pedido urgente que quedaría para el viernes, un día después de su compromiso.',
    next: 'Comparar el ajuste',
  },
  {
    title: 'Comparar · Proteger la entrega del jueves',
    text: 'El programador pregunta a la IA qué restricción podría ajustar. El equipo confirma que el pedido regular admite un día más y vuelve a correr el solver con esa condición.',
    note: 'En el escenario ajustado, ese segundo pedido urgente se fabrica el jueves en la línea 2 y el pedido regular pasa al viernes.',
    next: 'Volver al inicio',
  },
];

const regular = { text: 'Pedido regular', style: 'changed' };
const urgent = { text: 'Pedido urgente', style: 'changed' };
const maintenance = { text: 'Mantenimiento', style: 'attention' };
const empty = '—';

function drawPlan(caption, variant) {
  const friday = { text: 'Urgente · tarde', style: 'attention' };
  const lineTwo = {
    manual: ['Ref. B', 'Ref. B', 'Ref. C', 'Pedido regular', 'Urgente por ubicar'],
    initial: ['Ref. B', 'Ref. B', 'Ref. C', 'Pedido regular', friday],
    adjusted: ['Ref. B', 'Ref. B', 'Ref. C', urgent, regular],
  };
  const lines = [
    ['Ref. A', 'Ref. A', 'Ref. A', 'Ref. A', empty],
    lineTwo[variant],
    ['Ref. C', 'Ref. C', 'Mezcla nueva', maintenance, 'Ref. C'],
    ['Ref. D', 'Ref. D', 'Ref. D', 'Ref. D', empty],
    ['Ref. E', 'Ref. E', 'Ref. E', 'Ref. F', 'Ref. F'],
  ];

  const table = document.createElement('table');
  table.className = 'production-table production-table--' + variant;
  table.createCaption().textContent = caption;
  const heading = table.createTHead().insertRow();
  for (const label of ['Línea', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    heading.append(cell);
  }

  const body = table.createTBody();
  lines.forEach((days, index) => {
    const row = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = 'Línea ' + (index + 1);
    row.append(label);
    for (const [day, item] of days.entries()) {
      const cell = row.insertCell();
      const label = item.text ?? item;
      const block = document.createElement('span');
      block.textContent = label;
      if (label !== empty) {
        block.className = 'production-lot';
        block.style.setProperty('--day', day);
      }
      cell.className = item.style ?? '';
      if (variant === 'adjusted' && item === urgent) cell.classList.add('moved');
      cell.append(block);
    }
  });

  const wrapper = document.createElement('div');
  wrapper.className = 'production-table-wrap';
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', caption);
  wrapper.append(table);
  return wrapper;
}

function drawScene(manual) {
  const frame = document.createElement('figure');
  frame.className = 'schedule-scene ' + (manual ? 'schedule-scene--manual' : 'schedule-scene--solver');
  const caption = document.createElement('figcaption');
  caption.textContent = manual ? 'Lunes · referencias por programar' : 'Lunes · condiciones ingresadas al solver';
  frame.append(caption);

  const queue = document.createElement('ul');
  queue.className = 'schedule-queue';
  const inputs = manual
    ? ['Ref. A · línea 1', 'Ref. B · líneas 2 o 3', 'Ref. C · línea 4', 'Ref. D · línea 5', 'Urgente · línea 2']
    : ['Compromiso: urgente el lunes', 'Mantenimiento: línea 3 desde el mediodía', 'Ref. B: lote completo en un turno'];
  for (const input of inputs) {
    const item = document.createElement('li');
    item.textContent = input;
    queue.append(item);
  }
  frame.append(queue);

  const board = document.createElement('div');
  board.className = 'schedule-board';
  const corner = document.createElement('span');
  board.append(corner);
  for (const hour of ['06–10 h', '10–14 h', '14–18 h']) {
    const label = document.createElement('span');
    label.className = 'schedule-hour';
    label.textContent = hour;
    board.append(label);
  }
  for (let line = 1; line <= 5; line++) {
    const label = document.createElement('strong');
    label.textContent = 'Línea ' + line;
    label.style.gridRow = line + 1;
    label.style.gridColumn = 1;
    board.append(label);
    for (let slot = 0; slot < 3; slot++) {
      const well = document.createElement('span');
      well.className = 'schedule-well';
      well.style.gridRow = line + 1;
      well.style.gridColumn = slot + 2;
      well.setAttribute('aria-hidden', 'true');
      board.append(well);
    }
  }
  const lots = manual ? [
    ['Ref. A', 1, 1, 0, ''], ['Ref. B', 2, 1, 1, 'attempt'],
    ['Ref. C', 4, 2, 2, ''], ['Ref. D', 5, 1, 3, ''],
    ['Urgente', 2, 1, 4, 'conflict'], ['Ref. B', 3, 1, 5, 'retry'],
    ['Urgente', 2, 1, 5, 'retry'],
  ] : [
    ['Ref. A', 1, 1, 0, ''], ['Urgente', 2, 1, 0, 'priority'],
    ['Ref. B', 3, 1, 1, ''], ['Mantenimiento', 3, 3, 1, 'maintenance'],
    ['Ref. C', 4, 2, 1, ''], ['Ref. D', 5, 1, 2, ''],
  ];
  for (const [name, line, slot, order, type] of lots) {
    const lot = document.createElement('span');
    lot.className = 'schedule-block ' + type;
    lot.textContent = name;
    lot.style.gridRow = line + 1;
    lot.style.gridColumn = slot + 1;
    lot.style.setProperty('--order', order);
    board.append(lot);
  }
  frame.append(board);

  const note = document.createElement('p');
  note.className = 'scene-outcome';
  note.textContent = manual
    ? 'Choque en línea 2. Hay que deshacer esa asignación y volver a ubicar la referencia B.'
    : 'El solver reserva la línea 2 para el urgente y ubica la referencia B en la línea 3 antes del mantenimiento.';
  frame.append(note);
  return frame;
}

const controls = document.querySelector('.production-controls');
const stageButtons = [...controls.querySelectorAll('button')];
const panel = document.getElementById('production-panel');
const title = document.getElementById('stage-title');
const text = document.getElementById('stage-text');
const note = document.getElementById('stage-note');
const tables = document.getElementById('production-tables');
const scene = document.getElementById('production-scene');
const next = document.getElementById('stage-next');
const playback = document.querySelector('.production-playback');
const play = document.getElementById('production-play');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const stepTimes = [10500, 9500];
let activeStage = 0;
let timer = null;
let playing = false;
let stageDeadline = 0;
let remaining = stepTimes[0];

function stopPlayback() {
  window.clearTimeout(timer);
  if (playing && activeStage < stages.length - 1) remaining = Math.max(0, stageDeadline - Date.now());
  scene.classList.toggle('scene-paused', activeStage < stages.length - 1);
  playing = false;
  play.textContent = activeStage === stages.length - 1 ? 'Repetir animación' : 'Reproducir animación';
}

function scheduleNext() {
  if (activeStage === stages.length - 1) {
    stopPlayback();
    return;
  }
  stageDeadline = Date.now() + remaining;
  timer = window.setTimeout(() => {
    showStage(activeStage + 1);
    scheduleNext();
  }, remaining);
}

function startPlayback() {
  scene.classList.remove('scene-paused');
  playing = true;
  play.textContent = 'Pausar animación';
  scheduleNext();
}

function showStage(index) {
  activeStage = index;
  remaining = stepTimes[index] ?? 0;
  const stage = stages[index];
  stageButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  title.textContent = stage.title;
  text.textContent = stage.text;
  note.textContent = stage.note;
  next.textContent = stage.next;

  scene.replaceChildren();
  if (index < 2) {
    scene.append(drawScene(index === 0));
    tables.replaceChildren();
  } else {
    tables.replaceChildren(
      drawPlan('Propuesta inicial · la urgencia pasa al viernes', 'initial'),
      drawPlan('Propuesta ajustada · la urgencia se fabrica el jueves', 'adjusted'),
    );
  }
}

const summary = document.getElementById('stage-summary');
let observer;

function selectStage(index) {
  observer?.disconnect();
  window.clearTimeout(timer);
  summary.setAttribute('aria-live', 'polite');
  showStage(index);
  if (playing) scheduleNext();
  else scene.classList.remove('scene-paused');
}

stageButtons.forEach((button, index) => button.addEventListener('click', () => selectStage(index)));
next.addEventListener('click', () => selectStage((activeStage + 1) % stages.length));
play.addEventListener('click', () => {
  observer?.disconnect();
  if (playing) {
    stopPlayback();
    return;
  }
  summary.setAttribute('aria-live', 'off');
  if (activeStage === stages.length - 1) showStage(0);
  startPlayback();
});

showStage(0);
stopPlayback();
controls.hidden = false;
panel.hidden = false;
playback.hidden = false;

if (!motion.matches && 'IntersectionObserver' in window) {
  observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    startPlayback();
  }, { threshold: 0.5 });
  observer.observe(controls);
} else {
  scene.classList.remove('scene-paused');
}
motion.addEventListener('change', (event) => {
  if (event.matches) {
    observer?.disconnect();
    stopPlayback();
  }
});
