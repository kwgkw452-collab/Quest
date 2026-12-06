'use strict';

const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const lock = require('./certified.json');
const {validate} = require('../../prototype/common-engine-v2-audiofree/schema.cjs');

const catalogPath = lock.catalog;
const storyRoot = catalogPath.slice(0, -'catalog.json'.length);
const storyPath = /^prototype\/common-engine-v2-audiofree\/stories\/(S\d{3})\/story\.json$/;
const imagePath = /^images\/(\d{3})\/[a-zA-Z0-9_-]+\.png$/;
const sha = /^[a-f0-9]{40}$/;
const git = (...args) => execFileSync('git', args, {maxBuffer: 24 * 1024 * 1024});
const requireLock = (condition, message) => {
  if (!condition) throw Error(message);
};

function tree(ref) {
  return new Map(git('ls-tree', '-rz', ref).toString().split('\0').filter(Boolean).map(line => {
    const split = line.indexOf('\t');
    const [mode, type, gitBlob] = line.slice(0, split).split(' ');
    return [line.slice(split + 1), {mode, type, gitBlob}];
  }));
}

function blob(entry) {
  requireLock(entry?.type === 'blob' && entry.mode === '100644', 'Expected regular data file');
  return git('cat-file', 'blob', entry.gitBlob);
}

function check(baseSha, headSha) {
  requireLock(sha.test(baseSha ?? '') && sha.test(headSha ?? ''), 'Pass full base and head SHAs');
  git('merge-base', '--is-ancestor', baseSha, headSha);
  const base = tree(baseSha);
  const head = tree(headSha);

  for (const {path, mode, gitBlob} of lock.files) {
    if (path === catalogPath) continue;
    const actual = head.get(path);
    requireLock(actual?.mode === mode && actual.gitBlob === gitBlob, 'Certified file changed: ' + path);
  }

  for (const [path, entry] of base) {
    if (path === catalogPath) continue;
    const actual = head.get(path);
    requireLock(actual?.mode === entry.mode && actual.gitBlob === entry.gitBlob, 'Existing file changed: ' + path);
  }

  const newStories = new Map();
  const newImages = [];
  for (const [path, entry] of head) {
    if (base.has(path)) continue;
    const story = path.match(storyPath);
    const image = path.match(imagePath);
    requireLock(story || image, 'Path outside Story data and Graphics: ' + path);
    const id = story ? story[1] : 'S' + image[1];
    requireLock(Number(id.slice(1)) >= 9, 'Only S009 and later may be added: ' + path);
    const content = blob(entry);
    if (story) {
      const pack = JSON.parse(content);
      requireLock(pack.id === id, 'Story folder and ID differ: ' + path);
      assert.deepEqual(validate(pack), [], 'Invalid story package: ' + path);
      newStories.set(id, pack);
    } else {
      requireLock(content.length > 24 && content.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), 'Not a PNG: ' + path);
      requireLock(content.toString('ascii', 12, 16) === 'IHDR' && content.readUInt32BE(16) === 1560 && content.readUInt32BE(20) === 720, 'Graphic must be 1560 by 720: ' + path);
      newImages.push([id, path]);
    }
  }

  const oldCatalog = JSON.parse(blob(base.get(catalogPath)));
  const newCatalog = JSON.parse(blob(head.get(catalogPath)));
  const addedEntries = newCatalog.stories.slice(oldCatalog.stories.length);
  assert.deepEqual(newCatalog, {...oldCatalog, stories: [...oldCatalog.stories, ...addedEntries]}, 'Existing catalog entries cannot change');
  requireLock(addedEntries.length === newStories.size, 'Append one catalog entry per new Story');
  const ids = new Set(oldCatalog.stories.map(entry => entry.id));
  for (const entry of addedEntries) {
    const id = entry?.id;
    requireLock(newStories.has(id) && !ids.has(id), 'Unexpected or duplicate catalog ID');
    assert.deepEqual(entry, {id, path: './' + id + '/story.json', status: 'QA_CANDIDATE', legacySave: false});
    ids.add(id);
  }
  for (const [id, path] of newImages) {
    requireLock(newStories.has(id), 'Graphic must accompany its new Story: ' + path);
  }
  for (const [id, pack] of newStories) {
    for (const scene of Object.values(pack.scenes)) {
      for (const step of scene.steps) {
        if (step.type !== 'scene') continue;
        requireLock(typeof step.asset === 'string' && imagePath.test(step.asset) &&
          step.asset.startsWith('images/' + id.slice(1) + '/') && newImages.some(([, path]) => path === step.asset),
        'Scene graphic must be added to this Story: ' + step.asset);
      }
    }
  }

  console.log('Story LOCK PASS. Certified: ' + lock.certifiedCommit + '; checked Story IDs: ' + [...newStories.keys()].join(', '));
}

try {
  check(process.argv[2], process.argv[3]);
} catch (error) {
  console.error('Story LOCK FAIL:', error.message);
  process.exitCode = 1;
}
