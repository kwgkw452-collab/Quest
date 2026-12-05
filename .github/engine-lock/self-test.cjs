'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {spawnSync, execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const checker = path.join(__dirname, 'check.cjs');
const {catalog} = require('./certified.json');
const base = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const root = catalog.slice(0, -'catalog.json'.length);
const story = {
  schemaVersion: 1, id: 'S009', title: 'LOCK fixture', entry: 'start',
  sceneOrder: ['start'], scenes: {start: {steps: [{type: 'line', text: 'Hello.'}, {type: 'end'}]}},
  challenges: {}, saveKeys: {}
};
const indexRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'quest-lock-'));
test.after(() => fs.rmSync(indexRoot, {recursive: true, force: true}));
let serial = 0;

function candidate(changes) {
  const env = {...process.env, GIT_INDEX_FILE: path.join(indexRoot, 'index-' + ++serial),
    GIT_AUTHOR_NAME: 'LOCK fixture', GIT_COMMITTER_NAME: 'LOCK fixture',
    GIT_AUTHOR_EMAIL: 'lock@example.invalid', GIT_COMMITTER_EMAIL: 'lock@example.invalid'};
  const git = (args, input) => execFileSync('git', args, {encoding: 'utf8', env, input}).trim();
  git(['read-tree', base]);
  for (const [file, data] of Object.entries(changes)) {
    const hash = git(['hash-object', '-w', '--stdin'], data);
    git(['update-index', '--add', '--cacheinfo', '100644,' + hash + ',' + file]);
  }
  return git(['commit-tree', git(['write-tree']), '-p', base, '-m', 'Unpublished LOCK fixture']);
}

const run = changes => spawnSync(process.execPath, [checker, base, candidate(changes)], {encoding: 'utf8'});
const baselineCatalog = JSON.parse(execFileSync('git', ['show', base + ':' + catalog], {encoding: 'utf8'}));

test('S009 data and a Graphic can be registered without changing the engine', () => {
  const asset = 'images/009/lock-fixture.png';
  const graphic = execFileSync('git', ['show', base + ':images/007/S007-Scene-01.png'], {maxBuffer: 12 * 1024 * 1024});
  const pack = structuredClone(story);
  pack.scenes.start.steps.unshift({type: 'scene', asset});
  const entry = {id: 'S009', path: './S009/story.json', status: 'QA_CANDIDATE', legacySave: false};
  const result = run({
    [root + 'S009/story.json']: JSON.stringify(pack),
    [asset]: graphic,
    [catalog]: JSON.stringify({...baselineCatalog, stories: [...baselineCatalog.stories, entry]})
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /S009/);
});

for (const [label, file] of Object.entries({
  runner: root.replace('stories/', '') + 'runner.cjs',
  judge: root.replace('stories/', '') + 'judge.cjs',
  workflow: '.github/workflows/common-v2-story-lock.yml',
  manifest: '.github/engine-lock/certified.json',
  guard: '.github/engine-lock/check.cjs',
  specification: 'docs/COMMON_ENGINE_V2_UI_SPEC_V1_LOCK.md',
  expectations: root.replace('stories/', '') + 'pico-support-v2.test.cjs',
  addedExecutable: root + 'S009/run.js',
})) {
  test('reject ' + label, () => {
    const result = run({[file]: 'intentional unauthorized content\n'});
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(file), result.stderr);
  });
}

test('reject edits to previously approved catalog entries', () => {
  const bad = structuredClone(baselineCatalog);
  bad.stories[0].path = './S009/story.json';
  const result = run({[catalog]: JSON.stringify(bad)});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Existing catalog entries/);
});
