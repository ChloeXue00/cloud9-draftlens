export const ROLES = ['Top', 'Jungle', 'Mid', 'Bot', 'Support'];
export const TEAMS = ['ours', 'opponent'];

const name = value => typeof value === 'string' && value.trim() === value &&
  value.length > 0 && value.length <= 75 && !/[\u0000-\u001f]/.test(value);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validateDraft(picks, bans, label, complete) {
  assert(Array.isArray(picks) && Array.isArray(bans), label + ' requires picks and bans arrays.');
  assert(picks.length <= 10 && bans.length <= 10, label + ' exceeds ten picks or bans.');
  const champions = new Set();
  for (const champion of bans) {
    assert(name(champion) && !champions.has(champion), label + ' has a missing or duplicate ban.');
    champions.add(champion);
  }
  const slots = new Set();
  for (const pick of picks) {
    assert(pick && TEAMS.includes(pick.team) && ROLES.includes(pick.role) && name(pick.champion),
      label + ' contains an invalid pick. Use a valid team, role and champion name.');
    const slot = pick.team + '/' + pick.role;
    assert(!slots.has(slot) && !champions.has(pick.champion), label + ' reuses a slot or a champion.');
    slots.add(slot);
    champions.add(pick.champion);
  }
  assert(!complete || slots.size === 10, label + ' needs five locked picks for each team.');
}

export function validate(input) {
  assert(input && name(input.opponent) && name(input.source), 'Enter an opponent and source label.');
  assert(Array.isArray(input.history) && input.history.length <= 1000, 'History must contain at most 1,000 games.');
  const ids = new Set();
  for (const record of input.history) {
    assert(record && name(record.id) && !ids.has(record.id) && name(record.patch) &&
      ['Blue', 'Red'].includes(record.side), 'Each history game needs a unique ID, patch and opponent side.');
    validateDraft(record.picks, record.bans, record.id, true);
    ids.add(record.id);
  }
  for (const role of ROLES) {
    const list = input.pool?.[role];
    assert(Array.isArray(list) && list.length <= 30 && list.every(name) && new Set(list).size === list.length,
      'Provide a unique, ordered comfort list for ' + role + '.');
  }
  assert(Array.isArray(input.series) && input.series.length === 5, 'Provide five scenario game objects.');
  const carried = new Set();
  let incomplete = false;
  for (const [index, game] of input.series.entries()) {
    const label = 'Game ' + (index + 1);
    assert(game && typeof game === 'object', label + ' needs a draft object.');
    validateDraft(game.picks, game.bans, label, false);
    assert(!incomplete || (!game.picks.length && !game.bans.length), label + ' follows an incomplete game.');
    for (const champion of [...game.bans, ...game.picks.map(pick => pick.champion)]) {
      assert(!carried.has(champion), label + ' repeats ' + champion + ' from a completed game.');
    }
    for (const pick of game.picks) carried.add(pick.champion);
    incomplete ||= game.picks.length < 10;
  }
  return input;
}

export function analyze(input, gameNumber, { patch = '', side = '' } = {}) {
  validate(input);
  assert(Number.isInteger(gameNumber) && gameNumber >= 1 && gameNumber <= 5, 'Choose Game 1–5.');
  const earlier = input.series.slice(0, gameNumber - 1);
  assert(earlier.every(game => game.picks.length === 10), 'Complete the earlier games before advancing.');
  const game = input.series[gameNumber - 1];
  const excluded = new Map();
  earlier.forEach((draft, index) => draft.picks.forEach(({ champion, team }) =>
    excluded.set(champion, 'Picked in Game ' + (index + 1) + ' · ' + (team === 'ours' ? 'Our team' : 'Opponent'))));
  game.bans.forEach(champion => excluded.set(champion, 'Current game ban'));
  game.picks.forEach(({ champion }) => excluded.set(champion, 'Current game pick'));
  const history = input.history.filter(record => (!patch || record.patch === patch) && (!side || record.side === side));
  const tally = (records, list) => {
    const counts = new Map();
    for (const record of records) {
      for (const champion of list(record)) {
        if (!counts.has(champion)) counts.set(champion, []);
        counts.get(champion).push(record.id);
      }
    }
    return Array.from(counts, ([champion, ids]) => ({ champion, ids }))
      .sort((a, b) => b.ids.length - a.ids.length || a.champion.localeCompare(b.champion));
  };
  const roles = ROLES.map(role => ({
    role,
    locked: game.picks.find(pick => pick.team === 'ours' && pick.role === role)?.champion,
    pool: input.pool[role].map(champion => ({ champion, reason: excluded.get(champion) })),
    tendencies: tally(history, record => record.picks.filter(pick =>
      pick.team === 'opponent' && pick.role === role).map(pick => pick.champion)),
  }));
  return {
    roles, excluded, denominator: history.length, carriedCount: earlier.length * 10,
    bans: tally(history, record => record.bans), game, gameNumber, patch, side,
  };
}

export function brief(input, result) {
  const { gameNumber, patch, side, roles, denominator, excluded, bans } = result;
  const evidence = item => item.champion + ' ' + item.ids.length + '/' + denominator +
    ' (' + item.ids.join(', ') + ')';
  return [
    '# DraftLens — Game ' + gameNumber + ' prep',
    '', 'Opponent: ' + input.opponent, 'Source: ' + input.source,
    'Scope: ' + (patch || 'all patches') + ', ' + (side || 'both sides') + ', ' + denominator + ' historical games.',
    'Format: Hard Fearless. Historical frequency describes the sample.',
    ...(denominator < 4 ? ['Coverage: sparse sample. Verify more games before committing.'] : []),
    '', '## Role contingencies',
    ...roles.flatMap(row => {
      const legal = row.pool.filter(item => !item.reason).map(item => item.champion);
      return ['', '### ' + row.role,
        'Our plan: ' + (row.locked ? 'Locked ' + row.locked : legal.join(' → ') || 'Pool exhausted'),
        'Opponent repeat picks: ' + (row.tendencies.slice(0, 3).map(item =>
          evidence(item) + (excluded.has(item.champion) ? ' · unavailable' : '')).join('; ') || 'No records in scope')];
    }),
    '', '## Historical bans', ...bans.slice(0, 5).map(item => '- ' + evidence(item)),
    '', '## Current restrictions', ...Array.from(excluded, ([champion, reason]) => '- ' + champion + ' — ' + reason), '',
  ].join('\n');
}
