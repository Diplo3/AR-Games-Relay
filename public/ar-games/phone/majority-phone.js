'use strict';

const room = new URLSearchParams(location.search).get('room') || '';
const key = 'majority:lan:' + room;
let token = sessionStorage.getItem(key) || '';
let state;
let choice;
let pending = null;
let requestVersion = 0;
const status = document.querySelector('#status');
const play = document.querySelector('#play');
const score = document.createElement('div');
score.className = 'player-score';
score.hidden = true;
score.setAttribute('aria-live', 'polite');
const scoreLabel = document.createElement('span');
scoreLabel.textContent = 'Мои баллы';
const scoreValue = document.createElement('strong');
scoreValue.textContent = '0';
score.append(scoreLabel, scoreValue);
play.before(score);
const roundInfo = document.createElement('div');
roundInfo.className = 'phone-round-info';
roundInfo.hidden = true;
play.before(roundInfo);
function updateRoundInfo(next) {
  const display = next.phoneDisplay;
  const labels = [];
  if (next.registered && display && next.phase !== 'lobby') {
    if (display.round !== 'off' && display.current) labels.push('Раунд ' + display.current + (display.round === 'full' ? ' / ' + display.total : ''));
    if (display.count === 'connected') labels.push('Подключены: ' + next.connected);
    if (display.count === 'answered') labels.push('Ответили: ' + next.answered);
    if (display.count === 'progress') labels.push('Ответили: ' + next.answered + ' / ' + next.connected);
  }
  roundInfo.hidden = !labels.length;
  const caption = labels.join(' · ');
  if (roundInfo.textContent !== caption) roundInfo.textContent = caption;
}
let lastScore = 0;
function updateScore(next) {
  score.hidden = !next.registered;
  const points = Number(next.points) || 0;
  if (points === lastScore) return;
  scoreValue.textContent = new Intl.NumberFormat('ru-RU').format(points);
  if (points > lastScore && !matchMedia('(prefers-reduced-motion: reduce)').matches) score.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  lastScore = points;
}
let joining = false;
const cancelGesture = event => {
  if (event.cancelable && !event.target.closest('input, textarea')) event.preventDefault();
};
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) {
  document.addEventListener(type, cancelGesture, { passive: false });
}
for (const type of ['touchstart', 'touchmove']) {
  document.addEventListener(type, event => {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  }, { passive: false });
}
const phone = document.querySelector('.guest');
const portraitNotice = document.createElement('div');
portraitNotice.className = 'portrait-notice';
portraitNotice.textContent = 'Поверните телефон вертикально';
portraitNotice.setAttribute('role', 'status');
document.body.append(portraitNotice);
function checkOrientation() {
  const landscape = screen.orientation?.type ? screen.orientation.type.startsWith('landscape')
    : typeof window.orientation === 'number' ? Math.abs(window.orientation) === 90 : screen.width > screen.height;
  const blocked = navigator.maxTouchPoints > 0 && landscape;
  portraitNotice.hidden = !blocked;
  phone.inert = blocked;
}
screen.orientation?.addEventListener?.('change', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
window.addEventListener('resize', checkOrientation);
document.addEventListener('pointerup', () => {
  if (navigator.maxTouchPoints > 0) screen.orientation?.lock?.('portrait').catch(() => {});
}, { once: true });
checkOrientation();



function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

async function call(path, body) {
  if (window.majorityInternet) return window.majorityInternet(path, body);
  const url = new URL(path, location.origin);
  url.searchParams.set('room', room);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
  const response = await fetch(url, {
    cache: 'no-store', signal: controller.signal,
    method: body ? 'POST' : 'GET',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Нет связи с ведущим.');
  return data;
  } finally { clearTimeout(timeout); }
}

function registration() {
  const form = node('form', '', 'guest-registration');
  form.append(node('h1', 'Вход в игру'));
  for (const [field, caption] of [['name', 'Фамилия и имя'], ['team', 'Команда']]) {
    if (!state.registration[field]) continue;
    const label = node('label', caption);
    const input = node('input');
    input.name = field;
    input.maxLength = field === 'name' ? 80 : 48;
    input.required = field === 'name';
    label.append(input);
    form.append(label);
  }
  const submit = node('button', 'Войти в игру', 'confirm');
  form.append(submit);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      ({ token } = await call('/join', Object.fromEntries(new FormData(form))));
      sessionStorage.setItem(key, token);
      await sync();
    } catch (error) { status.textContent = error.message; submit.disabled = false; }
  });
  return form;
}

function render() {
  if (!state.registered) {
    if (!state.registration.name && !state.registration.team) {
      play.replaceChildren(node('h1', 'Подключение к игре…', 'waiting'));
      return;
    }
    play.replaceChildren(registration());
    return;
  }
  if (state.phase === 'lobby') { play.replaceChildren(node('h1', 'Ждём начала игры', 'waiting')); return; }
  if (state.phase === 'result') {
    const cards = node('div', '', 'guest-result-grid');
    for (const answer of state.results.entries) {
      const selected = state.results.winners.includes(answer.letter);
      const card = node('article', '', 'guest-result tone-' + answer.letter + (selected ? ' result-featured' : ''));
      card.append(node('strong', answer.percent + '%'), node('span', answer.text));
      cards.append(card);
    }
    play.replaceChildren(node('h1', 'Результат раунда'), cards);
    if (state.mode === 'elimination') play.append(node('p', state.eliminated ? 'Дальше вы зритель этого режима.' : 'Вы остались в игре.', 'waiting'));
    return;
  }
  if (state.mode === 'elimination' && state.eliminated) {
    play.replaceChildren(node('h1', 'Вы зритель этого режима', 'waiting')); return;
  }
  if (state.vote || state.phase !== 'vote') {
    play.replaceChildren(node('h1', state.vote ? 'Ответ принят' : 'Голосование закрыто', 'waiting'));
    return;
  }
  const list = node('div', '', 'guest-answers');
  const submit = node('button', 'Подтвердить ответ', 'confirm');
  submit.disabled = !choice || pending;
  for (const answer of state.options) {
    const button = node('button', '', 'tone-' + answer.letter + ' text-only');
    button.append(node('span', answer.letter, 'letter'), node('strong', answer.text));
    button.setAttribute('aria-pressed', String(choice === answer.letter));
    button.addEventListener('click', () => {
      choice = answer.letter;
      for (const option of list.children) option.setAttribute('aria-pressed', String(option === button));
      submit.disabled = pending;
    });
    list.append(button);
  }
  submit.addEventListener('click', async () => {
    if (!choice || pending) return;
    const request = { roundId: state.roundId, letter: choice };
    pending = request;
    submit.disabled = true;
    try {
      await call('/vote', request);
      await sync();
    } catch (error) { status.textContent = error.message; }
    finally {
      if (pending === request) {
        pending = null;
        const current = play.querySelector('.confirm');
        if (current && state.roundId === request.roundId) current.disabled = !choice;
      }
    }
  });
  play.replaceChildren(node('h1', state.question), list, submit);
}

async function sync() {
  const version = ++requestVersion;
  let next = await call('/state');
  if (!next.registered && !next.registration.name && !next.registration.team && !joining) {
    joining = true;
    try {
      ({ token } = await call('/join', {}));
      sessionStorage.setItem(key, token);
      next = await call('/state');
    } finally { joining = false; }
  }
  if (version !== requestVersion) return;
  // The host is authoritative. A phone clock may differ by minutes.
  const shouldChoose = next.registered && next.phase === 'vote' && !next.vote &&
    !(next.mode === 'elimination' && next.eliminated);
  const changed = !state || JSON.stringify(next.registration) !== JSON.stringify(state.registration) || ['registered', 'roundId', 'phase', 'vote', 'eliminated'].some(key => next[key] !== state[key]) ||
    (shouldChoose !== !!play.querySelector('.guest-answers'));
  if (state?.roundId !== next.roundId) { choice = null; pending = null; }
  state = next;
  updateScore(next);
  updateRoundInfo(next);
  status.textContent = 'На связи';
  if (changed) render();
}

let timer;
let polling = false;
async function poll() {
  if (polling) return;
  polling = true;
  clearTimeout(timer);
  try { await sync(); }
  catch (error) { status.textContent = error.message; }
  polling = false;
  timer = setTimeout(poll, 800 + Math.random() * 350);
}
window.addEventListener('online', poll);
window.addEventListener('pageshow', poll);
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
window.addEventListener('majority-state', poll);
poll();
