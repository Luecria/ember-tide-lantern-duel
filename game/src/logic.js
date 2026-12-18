// Ember & Tide — Lantern Duel logic.

import { buildDeck, mulberry32, shuffle } from './cards.js';

const HAND_SIZE = 5;
const TURN_ENERGY = 3;
const RIVAL_HEAL_THRESHOLD = 8;
const MAX_RIVAL_PLAYS = 100;

function makeFighter() {
  return {
    life: 20,
    maxLife: 20,
    block: 0,
    energy: TURN_ENERGY,
    hand: [],
    deck: [],
    discard: [],
  };
}

export function drawCards(state, who, n) {
  const target = typeof who === 'string' ? state[who] : who;

  if (
    !target ||
    !Array.isArray(target.hand) ||
    !Array.isArray(target.deck) ||
    !Array.isArray(target.discard)
  ) {
    return [];
  }

  const count = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  const baseSeed = Number.isFinite(Number(state.seed)) ? Number(state.seed) : 0;
  const whoOffset = who === 'rival' ? 1 : 0;
  const drawn = [];

  for (let index = 0; index < count; index += 1) {
    if (target.deck.length === 0) {
      if (target.discard.length === 0) break;

      const shuffleSeed = (
        baseSeed +
        whoOffset +
        (state.turn || 0) * 997 +
        target.hand.length * 131 +
        target.discard.length * 17
      ) >>> 0;

      target.deck = shuffle(target.discard, mulberry32(shuffleSeed));
      target.discard = [];
    }

    const card = target.deck.shift();
    if (!card) break;

    target.hand.push(card);
    drawn.push(card);
  }

  return drawn;
}

export function createGame(seed = 0) {
  const state = {
    seed,
    turn: 1,
    phase: 'title',
    score: 0,
    log: [],
    player: makeFighter(),
    rival: makeFighter(),
  };

  state.player.deck = buildDeck(mulberry32(seed));
  state.rival.deck = buildDeck(mulberry32(seed + 1));
  drawCards(state, 'player', HAND_SIZE);
  drawCards(state, 'rival', HAND_SIZE);

  return state;
}

export function startGame(state) {
  state.phase = 'play';
  state.log.push(`Turn ${state.turn}: the Lantern Duel begins.`);
  return state;
}

export function legalPlays(state) {
  if (state.phase !== 'play') return [];

  return state.player.hand.reduce((indices, card, index) => {
    if (card && card.cost <= state.player.energy) indices.push(index);
    return indices;
  }, []);
}

function damageFighter(target, amount) {
  const incoming = Math.max(0, Number(amount) || 0);
  const blocked = Math.min(target.block, incoming);
  target.block -= blocked;

  const damage = incoming - blocked;
  target.life = Math.max(0, target.life - damage);

  return { blocked, damage };
}

function applyCardEffects(state, who, card) {
  const actor = state[who];
  const other = who === 'player' ? 'rival' : 'player';
  const opponent = state[other];
  const events = [];

  if (card.attack > 0) {
    const { blocked, damage } = damageFighter(opponent, card.attack);
    if (who === 'player') state.score += damage;

    events.push({
      type: 'attack',
      source: who,
      target: other,
      cardId: card.id,
      amount: card.attack,
      blocked,
      damage,
    });
  }

  if (card.block > 0) {
    actor.block += card.block;
    events.push({ type: 'block', who, amount: card.block, total: actor.block });
  }

  if (card.heal > 0) {
    const before = actor.life;
    actor.life = Math.min(actor.maxLife, actor.life + card.heal);
    events.push({ type: 'heal', who, amount: actor.life - before, total: actor.life });
  }

  if (card.draw > 0) {
    const drawn = drawCards(state, who, card.draw);
    events.push({ type: 'draw', who, count: drawn.length, uids: drawn.map((cardDrawn) => cardDrawn.uid) });
  }

  return events;
}

export function playCard(state, index) {
  if (state.phase !== 'play') {
    return { ok: false, error: 'Cards can only be played during the play phase.' };
  }

  const hand = state.player.hand;
  if (!Number.isInteger(index) || index < 0 || index >= hand.length) {
    return { ok: false, error: 'Invalid card index.' };
  }

  const card = hand[index];
  if (card.cost > state.player.energy) {
    return { ok: false, error: 'Not enough energy.' };
  }

  state.player.energy -= card.cost;

  const events = [{ type: 'play', who: 'player', cardId: card.id, name: card.name }];
  events.push(...applyCardEffects(state, 'player', card));

  hand.splice(index, 1);
  state.player.discard.push(card);
  state.log.push(`Player plays ${card.name}: ${card.text}`);

  if (state.rival.life <= 0) state.phase = 'win';

  return { ok: true, events };
}

function chooseRivalCardIndex(rival) {
  const affordable = rival.hand.reduce((entries, card, index) => {
    if (card.cost <= rival.energy) entries.push({ card, index });
    return entries;
  }, []);

  if (affordable.length === 0) return -1;

  const pickBest = (entries, score) => {
    let best = entries[0];
    for (let index = 1; index < entries.length; index += 1) {
      if (score(entries[index].card) > score(best.card)) best = entries[index];
    }
    return best.index;
  };

  if (rival.life <= RIVAL_HEAL_THRESHOLD) {
    const heals = affordable.filter((entry) => entry.card.heal > 0);
    if (heals.length > 0) return pickBest(heals, (card) => card.heal);
  }

  const attacks = affordable.filter((entry) => entry.card.attack > 0);
  if (attacks.length > 0) return pickBest(attacks, (card) => card.attack);

  const utilities = affordable.filter((entry) => entry.card.block > 0 || entry.card.draw > 0);
  if (utilities.length > 0) {
    return pickBest(utilities, (card) => (card.block || 0) + (card.draw || 0));
  }

  return -1;
}

export function endTurn(state) {
  if (state.phase !== 'play') {
    return { ok: false, error: 'Cannot end turn outside the play phase.' };
  }

  const events = [];
  state.rival.block = 0;
  state.rival.energy = TURN_ENERGY;

  for (let plays = 0; plays < MAX_RIVAL_PLAYS; plays += 1) {
    const index = chooseRivalCardIndex(state.rival);
    if (index === -1) break;

    const card = state.rival.hand[index];
    state.rival.energy -= card.cost;

    events.push({ type: 'play', who: 'rival', cardId: card.id, name: card.name });
    events.push(...applyCardEffects(state, 'rival', card));

    state.rival.hand.splice(index, 1);
    state.rival.discard.push(card);
    state.log.push(`Rival plays ${card.name}: ${card.text}`);

    if (state.player.life <= 0) {
      state.phase = 'loss';
      break;
    }
  }

  if (state.player.life <= 0) state.phase = 'loss';

  state.player.block = 0;
  state.player.energy = TURN_ENERGY;
  drawCards(state, 'player', Math.max(0, HAND_SIZE - state.player.hand.length));
  state.turn += 1;

  return { ok: true, events };
}
