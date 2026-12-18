import { createGame, startGame, legalPlays, playCard, endTurn } from './logic.js';

const SUIT_GLYPH = {
  ember: '🔥',
  tide: '🌊',
  leaf: '🍃',
  stone: '🪨',
};

const SUIT_PITCH = {
  ember: 392,
  tide: 294,
  leaf: 440,
  stone: 247,
};

const VALID_SUITS = new Set(Object.keys(SUIT_GLYPH));
const MAX_ENERGY = 3;
const RIVAL_TURN_DELAY = 600;

const byId = (id) => document.getElementById(id);
const dom = {
  rivalLife: byId('rival-life'),
  rivalLifeFill: byId('rival-life-fill'),
  rivalBlock: byId('rival-block'),
  score: byId('score'),
  turnLabel: byId('turn-label'),
  rivalHand: byId('rival-hand'),
  banner: byId('banner'),
  log: byId('log'),
  playerLife: byId('player-life'),
  playerLifeFill: byId('player-life-fill'),
  playerBlock: byId('player-block'),
  energy: byId('energy'),
  deckCount: byId('deck-count'),
  discardCount: byId('discard-count'),
  endTurn: byId('end-turn'),
  restart: byId('restart'),
  mute: byId('mute'),
  playerHand: byId('player-hand'),
  titleScreen: byId('title-screen'),
  startBtn: byId('start-btn'),
  endScreen: byId('end-screen'),
  endTitle: byId('end-title'),
  endText: byId('end-text'),
  againBtn: byId('again-btn'),
  status: byId('status'),
  keeper: byId('keeper'),
};

let state = null;
let muted = false;
let bannerOverride = null;
let turnPending = false;
let turnToken = 0;
let audioCtx = null;

function setText(element, value) {
  if (element) element.textContent = String(value);
}

function setHidden(element, hidden) {
  if (!element) return;
  element.classList.toggle('hidden', hidden);
  element.setAttribute('aria-hidden', String(hidden));
}

function safeNumber(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function randomSeed() {
  return Math.floor(Math.random() * 0x7fffffff) + 1;
}

function parseSeed(params) {
  const raw = params.get('seed');
  if (raw === null || raw === '') return 7;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 7;
}

function getAudio() {
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioCtx = new AudioCtor();
    } catch (_error) {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function unlockAudio() {
  getAudio();
}

function tone(frequency, offset, duration, type = 'sine', volume = 0.06, endFrequency = null) {
  if (muted) return;
  const context = getAudio();
  if (!context) return;

  const start = context.currentTime + offset;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
  if (endFrequency !== null) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + Math.min(0.018, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function sound(kind, frequency = 330) {
  if (muted) return;

  if (kind === 'play') {
    tone(frequency, 0, 0.18, 'triangle', 0.075);
    tone(frequency * 1.5, 0.035, 0.12, 'sine', 0.028);
    return;
  }

  if (kind === 'hit') {
    tone(105, 0, 0.24, 'sawtooth', 0.11, 52);
    tone(64, 0.035, 0.18, 'sine', 0.08, 40);
    return;
  }

  if (kind === 'heal') {
    tone(330, 0, 0.16, 'sine', 0.055, 440);
    tone(440, 0.1, 0.22, 'sine', 0.05, 659);
    return;
  }

  if (kind === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
      tone(note, index * 0.105, 0.24, 'triangle', 0.065);
    });
    return;
  }

  if (kind === 'lose') {
    [329.63, 277.18, 220, 164.81].forEach((note, index) => {
      tone(note, index * 0.13, 0.28, 'sawtooth', 0.045, note * 0.88);
    });
  }
}

function playCardSound(card) {
  const suit = card && VALID_SUITS.has(card.suit) ? card.suit : 'stone';
  sound('play', SUIT_PITCH[suit]);
  if (card && safeNumber(card.heal) > 0) sound('heal');
}

function legalIndexes() {
  if (!state || state.phase !== 'play') return new Set();
  try {
    return new Set(legalPlays(state));
  } catch (_error) {
    return new Set();
  }
}

function formatLogEntry(entry) {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') {
    if (typeof entry.text === 'string') return entry.text;
    if (typeof entry.message === 'string') return entry.message;
    if (typeof entry.msg === 'string') return entry.msg;
  }
  return entry == null ? '' : String(entry);
}

function renderLife(element, fill, unit) {
  const maxLife = Math.max(1, safeNumber(unit.maxLife, 20));
  const life = safeNumber(unit.life, 0);
  setText(element, `${life} / ${maxLife}`);
  if (fill) {
    const percent = Math.max(0, Math.min(100, (life / maxLife) * 100));
    fill.style.width = `${percent}%`;
  }
}

function renderEnergy(unit) {
  if (!dom.energy) return;
  const energy = safeNumber(unit.energy, 0);
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < MAX_ENERGY; index += 1) {
    const pip = document.createElement('span');
    pip.className = 'pip';
    if (index >= energy) pip.style.opacity = '0.25';
    fragment.append(pip);
  }

  fragment.append(document.createTextNode(` ${energy} / ${MAX_ENERGY} Energy`));
  dom.energy.replaceChildren(fragment);
  dom.energy.setAttribute('aria-label', `${energy} of ${MAX_ENERGY} energy remaining`);
}

function renderRivalHand(rival) {
  if (!dom.rivalHand) return;
  const fragment = document.createDocumentFragment();
  const cards = Array.isArray(rival.hand) ? rival.hand : [];

  cards.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card card-back';
    back.textContent = '✦';
    back.setAttribute('aria-hidden', 'true');
    fragment.append(back);
  });

  dom.rivalHand.replaceChildren(fragment);
}

function buildStats(card) {
  const parts = [];
  if (safeNumber(card.attack) !== 0) parts.push(`⚔ ${card.attack}`);
  if (safeNumber(card.block) !== 0) parts.push(`🛡 ${card.block}`);
  if (safeNumber(card.heal) !== 0) parts.push(`✚ ${card.heal}`);
  if (safeNumber(card.draw) !== 0) parts.push(`↻ ${card.draw}`);
  return parts.join('   ');
}

function shakeCard(index) {
  if (!dom.playerHand) return;
  const cardElement = dom.playerHand.querySelector(`.card[data-index="${index}"]`);
  if (!cardElement) return;
  cardElement.classList.remove('shake');
  void cardElement.offsetWidth;
  cardElement.classList.add('shake');
  window.setTimeout(() => cardElement.classList.remove('shake'), 420);
}

function createCardElement(card, index, playable) {
  const suit = VALID_SUITS.has(card.suit) ? card.suit : 'stone';
  const element = document.createElement('div');
  element.className = `card suit-${suit} ${playable ? 'playable' : 'unplayable'}`;
  element.dataset.index = String(index);
  if (card.uid != null) element.dataset.uid = String(card.uid);
  if (!playable) element.style.opacity = '0.55';

  element.setAttribute('role', 'button');
  element.setAttribute('tabindex', '0');
  element.setAttribute('aria-label', `${index + 1}. ${card.name || 'Card'}. Cost ${card.cost ?? 0}. ${card.text || ''}`);

  const cost = document.createElement('div');
  cost.className = 'card-cost';
  cost.textContent = String(card.cost ?? 0);

  const name = document.createElement('div');
  name.className = 'card-name';
  name.textContent = card.name || 'Unnamed Card';

  const art = document.createElement('div');
  art.className = 'card-art';
  art.textContent = card.art || SUIT_GLYPH[suit] || '✦';

  const text = document.createElement('div');
  text.className = 'card-text';
  text.textContent = card.text || '';

  element.append(cost, name, art, text);

  const statsText = buildStats(card);
  if (statsText) {
    const stats = document.createElement('div');
    stats.className = 'card-stats';
    stats.textContent = statsText;
    element.append(stats);
  }

  if (card.flavor) {
    const flavor = document.createElement('div');
    flavor.className = 'card-flavor';
    flavor.textContent = card.flavor;
    element.append(flavor);
  }

  const key = document.createElement('div');
  key.className = 'card-key';
  key.textContent = String(index + 1);
  element.append(key);

  element.addEventListener('click', () => play(index));
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    play(index);
  });

  return element;
}

function renderPlayerHand(player, legal) {
  if (!dom.playerHand) return;
  const fragment = document.createDocumentFragment();
  const cards = Array.isArray(player.hand) ? player.hand : [];

  cards.forEach((card, index) => {
    fragment.append(createCardElement(card, index, legal.has(index)));
  });

  dom.playerHand.replaceChildren(fragment);
}

function renderLog(log) {
  if (!dom.log) return;
  const fragment = document.createDocumentFragment();
  const entries = Array.isArray(log) ? log.slice(-5) : [];

  entries.forEach((entry) => {
    const item = document.createElement('li');
    item.textContent = formatLogEntry(entry);
    fragment.append(item);
  });

  dom.log.replaceChildren(fragment);
}

function bannerText() {
  if (!state) return '';
  if (state.phase === 'title') return 'Ember & Tide — Lantern Duel';
  if (state.phase === 'win') return 'The lanterns are yours.';
  if (state.phase === 'loss') return 'The Keeper takes the last light.';
  return bannerOverride || 'Your move — choose a card.';
}

function statusSummary(legal) {
  if (!state) return '';
  if (state.phase === 'title') return 'Press Start to light the lanterns.';
  if (state.phase === 'win') return `Victory — ${state.score} lanterns lit in ${state.turn} turns.`;
  if (state.phase === 'loss') return `Defeat — ${state.score} lanterns lit after ${state.turn} turns.`;
  const count = legal.size;
  return `Turn ${state.turn} · ${count} playable · ${state.player.energy} energy · Rival ${state.rival.life} life`;
}

function renderEndScreen() {
  const ended = state.phase === 'win' || state.phase === 'loss';
  setHidden(dom.endScreen, !ended);
  if (!ended) return;

  setText(dom.endTitle, state.phase === 'win' ? 'Victory' : 'Defeat');
  setText(dom.endText, `Lanterns lit: ${state.score}  ·  Turns: ${state.turn}`);
}

function renderKeeper() {
  if (!dom.keeper) return;
  let mood = 'watching';
  if (state.phase === 'win') mood = 'defeated';
  else if (state.phase === 'loss') mood = 'victorious';
  else if (state.rival.life <= 5) mood = 'wounded';
  dom.keeper.dataset.mood = mood;
  dom.keeper.setAttribute('aria-label', `The Keeper, ${mood}`);
}

function render() {
  if (!state) return;
  const { player, rival } = state;
  const legal = legalIndexes();

  renderLife(dom.playerLife, dom.playerLifeFill, player);
  renderLife(dom.rivalLife, dom.rivalLifeFill, rival);
  setText(dom.playerBlock, `Block ${safeNumber(player.block)}`);
  setText(dom.rivalBlock, `Block ${safeNumber(rival.block)}`);
  setText(dom.score, `Lanterns lit: ${safeNumber(state.score)}`);
  setText(dom.turnLabel, `Turn ${safeNumber(state.turn, 1)}`);
  renderEnergy(player);
  setText(dom.deckCount, Array.isArray(player.deck) ? player.deck.length : 0);
  setText(dom.discardCount, Array.isArray(player.discard) ? player.discard.length : 0);
  renderRivalHand(rival);
  renderPlayerHand(player, legal);
  renderLog(state.log);

  setText(dom.banner, bannerText());
  setText(dom.status, statusSummary(legal));

  setHidden(dom.titleScreen, state.phase !== 'title');
  renderEndScreen();
  if (dom.endTurn) dom.endTurn.disabled = state.phase !== 'play' || turnPending;
  renderKeeper();
}

function checkEnd() {
  if (!state) return false;
  const previousPhase = state.phase;

  if (safeNumber(state.player.life, 1) <= 0) {
    state.phase = 'loss';
  } else if (safeNumber(state.rival.life, 1) <= 0 || safeNumber(state.score) >= 20) {
    state.phase = 'win';
  }

  if (state.phase === previousPhase) return false;

  bannerOverride = null;
  turnPending = false;
  if (state.phase === 'win') sound('win');
  if (state.phase === 'loss') sound('lose');
  return true;
}

function play(index) {
  if (!state || state.phase !== 'play' || turnPending) return;
  const card = Array.isArray(state.player.hand) ? state.player.hand[index] : null;
  if (!card) return;

  let result;
  try {
    result = playCard(state, index);
  } catch (error) {
    console.error('playCard failed', error);
    return;
  }

  const ok = result === true || Boolean(result && (result.ok || result.success));
  if (!ok) {
    shakeCard(index);
    return;
  }

  ensureAudioForAction();
  playCardSound(card);
  bannerOverride = card.name || 'Card played';
  render();
  if (checkEnd()) render();
}

function ensureAudioForAction() {
  if (!muted) getAudio();
}

function handleEndTurn() {
  if (!state || state.phase !== 'play' || turnPending) return;
  ensureAudioForAction();
  turnPending = true;
  if (dom.endTurn) dom.endTurn.disabled = true;
  bannerOverride = 'The Keeper moves…';
  setText(dom.banner, bannerOverride);

  const token = ++turnToken;
  window.setTimeout(() => {
    if (token !== turnToken || !state || state.phase !== 'play') return;
    turnPending = false;
    endTurn(state);
    bannerOverride = null;
    sound('hit');
    checkEnd();
    render();
  }, RIVAL_TURN_DELAY);
}

function beginRun() {
  const next = startGame(state);
  if (next && typeof next === 'object' && next.player) state = next;
}

function newGame(seed) {
  turnToken += 1;
  turnPending = false;
  bannerOverride = null;
  state = createGame(seed);
  render();
}

function handleStart() {
  if (!state) return;
  ensureAudioForAction();
  beginRun();
  bannerOverride = null;
  turnPending = false;
  render();
}

function restartRun() {
  ensureAudioForAction();
  newGame(randomSeed());
  beginRun();
  bannerOverride = null;
  turnPending = false;
  render();
}

function toggleMute() {
  muted = !muted;
  if (!muted) ensureAudioForAction();
  if (dom.mute) {
    dom.mute.setAttribute('aria-pressed', String(muted));
    dom.mute.textContent = muted ? 'Sound Off' : 'Sound On';
  }
}

function handleKeydown(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const { key } = event;

  if (key >= '1' && key <= '5') {
    event.preventDefault();
    play(Number(key) - 1);
    return;
  }

  if (key === 'e' || key === 'E') {
    if (dom.endTurn && !dom.endTurn.disabled) {
      event.preventDefault();
      handleEndTurn();
    }
    return;
  }

  if (key === 'r' || key === 'R') {
    event.preventDefault();
    restartRun();
    return;
  }

  if (key === 'm' || key === 'M') {
    event.preventDefault();
    toggleMute();
  }
}

function bindEvents() {
  dom.startBtn?.addEventListener('click', handleStart);
  dom.againBtn?.addEventListener('click', restartRun);
  dom.restart?.addEventListener('click', restartRun);
  dom.endTurn?.addEventListener('click', handleEndTurn);
  dom.mute?.addEventListener('click', toggleMute);
  document.addEventListener('keydown', handleKeydown);
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
}

function applyShotMode(shot, seed) {
  newGame(seed);

  if (shot === 'play') {
    beginRun();
    state.rival.life = 13;
    state.player.life = 16;
    state.player.block = 4;
    state.rival.block = 3;
    state.score = 7;
    state.turn = 4;
    const entries = state.log;
    if (Array.isArray(entries)) {
      entries.push(
        'You called the ember ward and struck for 4.',
        'The Keeper raised a stone bulwark.',
        'A tide lantern flickers at the edge of the grove.',
      );
    }
    render();
  } else if (shot === 'win') {
    beginRun();
    state.rival.life = 0;
    state.phase = 'win';
    state.score = 20;
    render();
  } else if (shot === 'loss') {
    beginRun();
    state.player.life = 0;
    state.phase = 'loss';
    render();
  } else if (shot === 'title') {
    render();
  } else {
    render();
  }

  window.__shotReady = true;
}

function init() {
  if (dom.mute) {
    dom.mute.setAttribute('aria-pressed', 'false');
    dom.mute.textContent = 'Sound On';
  }
  bindEvents();

  const params = new URLSearchParams(window.location.search);
  applyShotMode(params.get('shot'), parseSeed(params));
}

init();
