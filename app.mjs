import { analyze, brief, ROLES, TEAMS, validate } from './engine.mjs';
import { example } from './sample.mjs';

const $ = id => document.getElementById(id);
let data = structuredClone(example);
let gameNumber = 3;
let result;

function element(tag, label, className) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function notice(message) {
  $('status').textContent = message;
  $('status').hidden = !message;
}

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = element('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openEvidence(item) {
  $('evidence-title').textContent = item.champion + ' · ' + item.ids.length + '/' + result.denominator;
  $('evidence-note').textContent = data.source + ' · ' + (result.patch || 'all patches') + ' · ' + (result.side || 'both sides');
  $('evidence-rows').replaceChildren(...item.ids.map(id => {
    const row = data.history.find(record => record.id === id);
    return element('li', row.id + ' · patch ' + row.patch + ' · opponent ' + row.side);
  }));
  $('evidence').showModal();
}

function frequencyButton(item, label) {
  const button = element('button', undefined, 'history');
  const name = element('span', item.champion);
  const blocked = result.excluded.get(item.champion);
  if (blocked) name.append(element('small', blocked));
  const track = element('span', undefined, 'meter');
  const fill = element('i');
  fill.style.width = (100 * item.ids.length / result.denominator) + '%';
  track.append(fill);
  button.append(name, element('span', item.ids.length + '/' + result.denominator, 'count'), track);
  button.setAttribute('aria-label', item.champion + ' ' + item.ids.length + ' of ' + result.denominator + ' ' + label + ', view evidence');
  button.addEventListener('click', () => openEvidence(item));
  return button;
}

function renderRole(row) {
  const node = element('article', undefined, 'role-row');
  node.setAttribute('aria-label', row.role);
  const pool = element('div', undefined, 'pool');
  if (row.locked) {
    pool.append(element('span', row.locked + ' · locked', 'pill lead'));
  } else {
    const lead = row.pool.find(item => !item.reason);
    if (!lead) pool.append(element('span', 'Pool exhausted', 'hint empty'));
    for (const item of row.pool) {
      const label = item.champion + (item.reason ? ' · blocked' : '');
      const chip = element('span', label, 'pill' + (item.reason ? ' blocked' : item === lead ? ' lead' : ''));
      if (item.reason) chip.title = item.reason;
      pool.append(chip);
    }
  }
  const history = element('div', undefined, 'role-history');
  if (row.tendencies.length) {
    history.append(frequencyButton(row.tendencies[0], 'picks'));
    if (row.tendencies.length > 1) {
      const more = element('details');
      more.append(element('summary', 'More picks'));
      for (const item of row.tendencies.slice(1)) more.append(frequencyButton(item, 'picks'));
      history.append(more);
    }
  } else {
    history.append(element('span', 'No records in scope', 'hint'));
  }
  node.append(element('h3', row.role, 'role-label'), pool, history);
  return node;
}

function render() {
  result = analyze(data, gameNumber, { patch: $('patch').value, side: $('side').value });
  $('opponent').textContent = data.opponent;
  $('source').textContent = data.source;
  $('carried').textContent = result.carriedCount;
  $('current').textContent = result.excluded.size - result.carriedCount;
  $('sample').textContent = result.denominator;
  $('games').replaceChildren(...data.series.map((game, index) => {
    const number = index + 1;
    const label = element('button', 'Game ' + number, gameNumber === number ? 'active' : '');
    label.disabled = data.series.slice(0, index).some(previous => previous.picks.length < 10);
    label.setAttribute('aria-current', gameNumber === number ? 'step' : 'false');
    label.append(element('small', label.disabled ? 'Earlier draft incomplete' : game.picks.length === 10 ? 'Lineups locked' : 'Planning'));
    label.addEventListener('click', () => { gameNumber = number; notice(''); render(); });
    return label;
  }));
  $('roles').replaceChildren(...result.roles.map(renderRole));
  $('coverage').textContent = result.denominator === 0 ? 'No games match this scope.' :
    result.denominator < 4 ? 'Sparse sample. Verify more games before committing.' : 'Pick and ban counts describe this sample.';
  $('historic-bans').replaceChildren(...(result.bans.length ?
    result.bans.slice(0, 4).map(item => frequencyButton(item, 'bans')) :
    [element('span', 'No bans in scope', 'hint')]));
  const restrictionList = element('ul', undefined, 'restriction-list');
  for (const [champion, reason] of [...result.excluded].reverse()) {
    const item = element('li');
    item.append(element('strong', champion), element('span', reason));
    restrictionList.append(item);
  }
  const details = element('details');
  details.append(element('summary', 'View ' + result.excluded.size + ' restrictions'), restrictionList);
  $('restrictions').replaceChildren(result.excluded.size ? details : element('p', 'No restrictions in this draft.', 'hint'));
}

function setData(next, selectedGame) {
  data = validate(next);
  gameNumber = selectedGame;
  const patches = [...new Set(data.history.map(record => record.patch))].sort().reverse();
  $('patch').replaceChildren(...['', ...patches].map(patch => {
    const option = element('option', patch || 'All patches');
    option.value = patch;
    return option;
  }));
  $('side').value = '';
  render();
}

function editDraft() {
  $('editor-title').textContent = 'Edit Game ' + gameNumber;
  $('edit-error').hidden = true;
  $('edit-bans').value = result.game.bans.join(', ');
  $('edit-picks').replaceChildren(...TEAMS.map(team => {
    const column = element('div');
    column.append(element('h3', team === 'ours' ? 'Our team' : 'Opponent'));
    for (const role of ROLES) {
      const label = element('label', role);
      const input = element('input');
      input.name = team + '-' + role;
      input.maxLength = 75;
      input.value = result.game.picks.find(pick => pick.team === team && pick.role === role)?.champion || '';
      label.append(input);
      column.append(label);
    }
    return column;
  }));
  $('editor').showModal();
}

$('edit-form').addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget);
  const next = structuredClone(data);
  next.series[gameNumber - 1] = {
    picks: TEAMS.flatMap(team => ROLES.map(role => ({
      team, role, champion: fields.get(team + '-' + role).trim(),
    }))).filter(pick => pick.champion),
    bans: $('edit-bans').value.split(',').map(value => value.trim()).filter(Boolean),
  };
  try {
    data = validate(next);
  } catch (error) {
    $('edit-error').textContent = error.message;
    $('edit-error').hidden = false;
    return;
  }
  $('editor').close();
  notice('Game ' + gameNumber + ' scenario updated.');
  render();
});

$('patch').addEventListener('change', render);
$('side').addEventListener('change', render);
document.querySelector('[data-open=editor]').addEventListener('click', editDraft);
$('export').addEventListener('click', () => {
  download('draftlens-game-' + gameNumber + '.md', brief(data, result), 'text/markdown;charset=utf-8');
  notice('Game ' + gameNumber + ' brief exported.');
});
$('workspace').addEventListener('click', () => download('draftlens-workspace.json', JSON.stringify(data, null, 2), 'application/json'));
$('reset').addEventListener('click', () => { setData(structuredClone(example), 3); notice('Synthetic example restored.'); });
$('import').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async event => {
  const file = event.currentTarget.files[0];
  event.currentTarget.value = '';
  if (!file) return;
  try {
    if (file.size > 3_000_000) throw new Error('Choose a JSON file under 3 MB.');
    const next = validate(JSON.parse(await file.text()));
    const incomplete = next.series.findIndex(game => game.picks.length < 10);
    setData(next, incomplete === -1 ? 5 : incomplete + 1);
    notice('Imported ' + next.history.length + ' historical games.');
  } catch (error) {
    notice('Import failed. ' + error.message);
  }
});

setData(data, gameNumber);
