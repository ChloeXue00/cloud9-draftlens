import { ROLES } from './engine.mjs';

function roster(team, champions) {
  return champions.map((champion, index) => ({ team, role: ROLES[index], champion }));
}

const branches = [
  ['Flint', 'Canopy', 'Mirage', 'Vesper', 'Beacon'],
  ['Granite', 'Bracken', 'Nova', 'Lumen', 'Aegis'],
  ['Talus', 'Rook', 'Cyclone', 'Pulse', 'Harbor'],
  ['Quarry', 'Sable', 'Comet', 'Prism', 'Anchor'],
  ['Knoll', 'Zephyr', 'Tide', 'Meridian', 'Cinder'],
];
const opposition = [
  ['Bastion', 'Bramble', 'Glyph', 'Flicker', 'Lantern'],
  ['Rampart', 'Mantis', 'Rune', 'Kite', 'Balm'],
  ['Crag', 'Crest', 'Sphinx', 'Arrow', 'Ward'],
];
const replay = (ours, theirs) => [...roster('ours', ours), ...roster('opponent', theirs)];

export const example = {
  opponent: 'Northstar',
  source: 'Synthetic · Northstar scrim notebook · v1',
  history: ['Bramble', 'Bramble', 'Mantis', 'Crest', 'Bramble', 'Mantis'].map((jungle, index) => ({
    id: 'NS-' + String(index + 1).padStart(2, '0'),
    patch: index < 4 ? '16.24' : '16.23',
    side: index % 2 === 0 ? 'Blue' : 'Red',
    picks: replay(branches[index % 2], [
      index < 4 ? 'Bastion' : 'Rampart', jungle,
      index % 2 ? 'Rune' : 'Glyph', index % 3 ? 'Kite' : 'Flicker', index % 2 ? 'Balm' : 'Lantern',
    ]),
    bans: index < 4 ? ['Sable', 'Meridian'] : ['Anchor'],
  })),
  pool: Object.fromEntries(ROLES.map((role, index) =>
    [role, branches.map(branch => branch[index])])),
  series: [
    { picks: replay(branches[0], opposition[0]), bans: ['Sable', 'Meridian'] },
    { picks: replay(branches[1], opposition[1]), bans: ['Crest'] },
    { picks: [], bans: ['Rook'] },
    { picks: [], bans: [] },
    { picks: [], bans: [] },
  ],
};
