const study = document.querySelector('.partner-study');
const slider = study.querySelector('input');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let frame;
function split(value) {
  slider.value = Math.round(value);
  study.querySelector('.study-image').style.setProperty('--split', value + '%');
  slider.setAttribute('aria-valuetext', 'Эскиз ' + slider.value + '%, визуализация ' + (100 - slider.value) + '%');
}
function moveTo(target, duration) {
  cancelAnimationFrame(frame);
  if (motion.matches) return split(target);
  const from = Number(slider.value);
  const start = performance.now();
  function draw(now) {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    split(from + (target - from) * (.5 - .5 * Math.cos(Math.PI * t)));
    if (t < 1) frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
slider.hidden = false;
if (!motion.matches) split(72);
moveTo(37, 1650);
slider.addEventListener('pointerdown', () => cancelAnimationFrame(frame));
slider.addEventListener('input', () => {
  cancelAnimationFrame(frame);
  split(slider.value);
});
for (const button of study.querySelectorAll('button')) {
  button.hidden = false;
  button.addEventListener('click', () => moveTo(Number(button.dataset.position), 670));
}

const stages = document.querySelector('.partner-stages');
const panels = stages.querySelectorAll('details');
for (const panel of panels) {
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    for (const other of panels) if (other !== panel) other.open = false;
    stages.dataset.step = panel.dataset.stage;
  });
}

const brief = document.querySelector('.brief-copy');
const mail = brief.querySelector('[data-mail]');
const copy = brief.querySelector('[data-copy]');
const note = brief.querySelector('[role=status]');
const fallback = brief.querySelector('textarea');
const address = note.textContent;
let message;
function compose() {
  const items = [...brief.querySelectorAll('input:checked')].map(input => input.value);
  const scope = items.length ? 'Прошу рассчитать стоимость и сроки изготовления.\n\n' + items.map(name => '• ' + name).join('\n')
    : 'Хочу обсудить проект и получить предварительный расчёт.';
  message = 'Здравствуйте!\n\n' + scope + '\n\nОбъект и город: \nСсылка на проект: \nЖелаемые сроки: \nКонтакт для связи: ';
  mail.href = 'mailto:' + address + '?subject=' + encodeURIComponent('Расчёт проекта') + '&body=' + encodeURIComponent(message.replaceAll('\n', '\r\n'));
  note.textContent = items.length ? 'Выбранные изделия добавлены в текст запроса.' : address;
  fallback.hidden = true;
}
brief.querySelector('fieldset').hidden = false;
copy.hidden = false;
brief.addEventListener('change', compose);
window.addEventListener('pageshow', compose);
compose();
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message);
    note.textContent = 'Запрос скопирован. Добавьте ссылку на проект и контакты.';
  } catch {
    note.textContent = 'Скопируйте выделенный текст запроса.';
    fallback.value = message;
    fallback.hidden = false;
    fallback.select();
  }
});
