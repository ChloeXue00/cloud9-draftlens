import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, brief, validate } from './engine.mjs';
import { example } from './sample.mjs';

const copy = () => structuredClone(example);
const jungle = result => result.roles.find(row => row.role === 'Jungle');

test('historical counts trace to distinct games and respect filters', () => {
  const all = analyze(example, 3);
  assert.equal(all.denominator, 6);
  assert.deepEqual(jungle(all).tendencies[0], { champion: 'Bramble', ids: ['NS-01', 'NS-02', 'NS-05'] });
  const patched = analyze(example, 3, { patch: '16.24' });
  assert.equal(patched.denominator, 4);
  assert.deepEqual(jungle(patched).tendencies[0].ids, ['NS-01', 'NS-02']);
  assert.equal(analyze(example, 3, { patch: '16.24', side: 'Red' }).denominator, 2);
});

test('both teams carry picks forward; earlier bans expire', () => {
  const result = analyze(example, 3);
  assert.equal(result.carriedCount, 20);
  assert.equal(result.excluded.size, 21);
  assert.match(result.excluded.get('Bramble'), /Game 1 · Opponent/);
  assert.match(result.excluded.get('Bracken'), /Game 2 · Our team/);
  assert.equal(result.excluded.get('Rook'), 'Current game ban');
  assert.equal(result.excluded.has('Sable'), false);
  assert.equal(analyze(example, 2).carriedCount, 10);
  assert.throws(() => analyze(example, 4), /Complete the earlier games/);
});

test('import rejects duplicate slots, conflicting picks, later edits and re-bans', () => {
  const scenario = copy();
  scenario.series[2].bans.push('Bramble');
  assert.throws(() => validate(scenario), /repeats Bramble/);
  scenario.series[2].bans.pop();
  scenario.series[2].picks = [
    { team: 'ours', role: 'Jungle', champion: 'Sable' },
    { team: 'ours', role: 'Jungle', champion: 'Zephyr' },
  ];
  assert.throws(() => validate(scenario), /reuses a slot/);
  scenario.series[2].picks[1] = { team: 'opponent', role: 'Jungle', champion: 'Sable' };
  assert.throws(() => validate(scenario), /reuses a slot/);
  scenario.series[2].picks = [];
  scenario.series[3].bans.push('Sable');
  assert.throws(() => validate(scenario), /follows an incomplete game/);
});

test('empty coverage and exhausted pools survive export', () => {
  const scenario = copy();
  scenario.pool.Jungle = ['Canopy', 'Rook'];
  const result = analyze(scenario, 3, { patch: 'missing' });
  assert.equal(result.denominator, 0);
  assert.deepEqual(jungle(result).tendencies, []);
  assert.match(brief(scenario, result), /Pool exhausted/);
  assert.match(brief(scenario, result), /sparse sample/);
});

test('eligible alternatives preserve authored order and briefs name evidence', () => {
  const result = analyze(example, 3, { patch: '16.24' });
  assert.deepEqual(jungle(result).pool.filter(item => !item.reason).map(item => item.champion), ['Sable', 'Zephyr']);
  assert.match(brief(example, result), /Bramble 2\/4 \(NS-01, NS-02\) · unavailable/);
  assert.match(brief(example, result), /Sable → Zephyr/);
});
