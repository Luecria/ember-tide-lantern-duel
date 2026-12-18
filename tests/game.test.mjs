import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createGame, startGame, legalPlays, playCard, endTurn } = require('../game/src/logic.js');

function makeCard(overrides = {}) {
  return {
    id: 'test-card',
    name: 'Test Card',
    suit: 'ember',
    cost: 1,
    attack: 0,
    block: 0,
    heal: 0,
    draw: 0,
    text: 'Test effect.',
    uid: 'test-card-1',
    ...overrides,
  };
}

function createStartedGame(seed) {
  return startGame(createGame(seed));
}

test('builds 24-card decks with unique uids', () => {
  const state = createGame(2026);
  const playerCards = [...state.player.hand, ...state.player.deck];
  const rivalCards = [...state.rival.hand, ...state.rival.deck];

  assert.equal(playerCards.length, 24);
  assert.equal(rivalCards.length, 24);

  for (const cards of [playerCards, rivalCards]) {
    assert.ok(cards.every((card) => typeof card.uid === 'string' && card.uid.length > 0));
    assert.equal(new Set(cards.map((card) => card.uid)).size, 24);
  }
});

test('createGame starts on the title screen with 5 cards and 20 life each', () => {
  const state = createGame(77);

  assert.equal(state.seed, 77);
  assert.equal(state.turn, 1);
  assert.equal(state.phase, 'title');
  assert.equal(state.score, 0);
  assert.deepEqual(state.log, []);

  assert.equal(state.player.life, 20);
  assert.equal(state.player.maxLife, 20);
  assert.equal(state.player.block, 0);
  assert.equal(state.player.energy, 3);
  assert.equal(state.player.hand.length, 5);

  assert.equal(state.rival.life, 20);
  assert.equal(state.rival.maxLife, 20);
  assert.equal(state.rival.block, 0);
  assert.equal(state.rival.energy, 3);
  assert.equal(state.rival.hand.length, 5);
});

test('playCard spends energy, damages the rival, and scores', () => {
  const state = createStartedGame(7);
  const attack = makeCard({
    id: 'test-strike',
    uid: 'test-strike-1',
    name: 'Test Strike',
    cost: 1,
    attack: 3,
    text: 'Deal 3 damage.',
  });

  state.player.hand = [attack];
  state.player.energy = 3;
  state.rival.life = 20;
  state.rival.block = 0;
  state.score = 0;

  const result = playCard(state, 0);

  assert.equal(result.ok, true);
  assert.ok(Array.isArray(result.events));
  assert.equal(state.player.energy, 2);
  assert.equal(state.rival.life, 17);
  assert.equal(state.score, 3);
  assert.equal(state.player.hand.length, 0);
  assert.equal(state.player.discard[0], attack);
  assert.match(state.log.at(-1), /Player plays Test Strike/);
});

test('rival block absorbs damage before life and score', () => {
  const state = createStartedGame(8);
  state.player.hand = [makeCard({ id: 'test-cut', uid: 'test-cut-1', cost: 1, attack: 3 })];
  state.player.energy = 3;
  state.rival.life = 20;
  state.rival.block = 2;
  state.score = 0;

  const result = playCard(state, 0);

  assert.equal(result.ok, true);
  assert.equal(state.rival.block, 0);
  assert.equal(state.rival.life, 19);
  assert.equal(state.score, 1);
});

test('illegal plays are rejected and legalPlays tracks affordable cards', () => {
  const state = createGame(11);
  const card = makeCard({ id: 'test-playable', uid: 'test-playable-1', cost: 2 });
  state.player.hand = [card, makeCard({ id: 'test-expensive', uid: 'test-expensive-1', cost: 4 })];

  assert.deepEqual(legalPlays(state), []);
  assert.equal(playCard(state, 0).ok, false);

  startGame(state);
  state.player.energy = 3;

  assert.deepEqual(legalPlays(state), [0]);
  assert.equal(playCard(state, 2).ok, false);

  state.player.energy = 1;
  assert.deepEqual(legalPlays(state), []);

  const rejected = playCard(state, 0);
  assert.equal(rejected.ok, false);
  assert.ok(rejected.error);
  assert.equal(state.player.hand.length, 2);
  assert.equal(state.player.energy, 1);
});

test('endTurn runs rival AI, absorbs with player block, redraws to 5, and advances turn', () => {
  const state = createStartedGame(23);
  const rivalAttack = makeCard({
    id: 'rival-strike',
    uid: 'rival-strike-1',
    name: 'Rival Strike',
    cost: 1,
    attack: 3,
    text: 'Deal 3 damage.',
  });

  state.player.hand = state.player.hand.slice(0, 2);
  state.player.block = 2;
  state.player.energy = 1;
  state.rival.hand = [rivalAttack];
  state.rival.block = 7;
  state.rival.energy = 0;

  const result = endTurn(state);

  assert.equal(result.ok, true);
  assert.ok(result.events.some((event) => event.type === 'play' && event.who === 'rival'));
  assert.equal(state.rival.block, 0);
  assert.equal(state.rival.energy, 2);
  assert.equal(state.rival.hand.length, 0);
  assert.equal(state.rival.discard[0], rivalAttack);
  assert.equal(state.player.life, 19);
  assert.equal(state.player.block, 0);
  assert.equal(state.player.energy, 3);
  assert.equal(state.player.hand.length, 5);
  assert.equal(state.turn, 2);
  assert.equal(state.phase, 'play');
  assert.match(state.log.at(-1), /Rival plays Rival Strike/);
});

test('rival prioritizes healing at low life before attacking', () => {
  const state = createStartedGame(24);
  const heal = makeCard({
    id: 'rival-heal',
    uid: 'rival-heal-1',
    name: 'Rival Remedy',
    cost: 1,
    heal: 2,
    text: 'Restore 2 health.',
  });
  const attack = makeCard({
    id: 'rival-bite',
    uid: 'rival-bite-1',
    name: 'Rival Bite',
    cost: 1,
    attack: 3,
    text: 'Deal 3 damage.',
  });

  state.rival.life = 8;
  state.rival.hand = [attack, heal];
  state.rival.energy = 0;
  state.player.life = 20;
  state.player.block = 0;

  const result = endTurn(state);

  assert.equal(result.ok, true);
  assert.equal(state.rival.life, 10);
  assert.equal(state.player.life, 17);
  assert.equal(state.rival.discard[0], heal);
  assert.equal(state.rival.discard[1], attack);
});

test('playCard sets phase to win when rival life reaches zero', () => {
  const state = createStartedGame(31);
  state.player.hand = [makeCard({ id: 'finisher', uid: 'finisher-1', cost: 1, attack: 3 })];
  state.player.energy = 3;
  state.rival.life = 2;
  state.rival.block = 0;

  const result = playCard(state, 0);

  assert.equal(result.ok, true);
  assert.equal(state.rival.life, 0);
  assert.equal(state.phase, 'win');
});

test('endTurn sets phase to loss when a rival attack drops player life to zero', () => {
  const state = createStartedGame(32);
  state.player.life = 2;
  state.player.block = 0;
  state.player.hand = [];
  state.rival.life = 20;
  state.rival.block = 0;
  state.rival.energy = 3;
  state.rival.hand = [makeCard({ id: 'rival-finisher', uid: 'rival-finisher-1', cost: 1, attack: 4 })];

  const result = endTurn(state);

  assert.equal(result.ok, true);
  assert.equal(state.player.life, 0);
  assert.equal(state.phase, 'loss');
});

test('same seed produces identical games', () => {
  const first = createGame(12345);
  const second = createGame(12345);
  const other = createGame(54321);

  assert.deepEqual(first, second);
  assert.deepEqual(
    first.player.hand.map((card) => card.uid),
    second.player.hand.map((card) => card.uid),
  );
  assert.notDeepEqual(
    first.player.deck.map((card) => card.uid),
    other.player.deck.map((card) => card.uid),
  );
});
