'use strict';

const chapter = new URLSearchParams(location.search).get('story');
if (!['S007', 'S008'].includes(chapter)) {
  location.replace('./journey.html?story=S007');
} else {
  const status = document.getElementById('status');
  const actions = document.getElementById('actions');
  new MutationObserver(() => {
    if (chapter !== 'S007' || !status.textContent.includes(' / ENDED / ') ||
        actions.querySelector('#continue-mistfang')) return;
    const next = document.createElement('button');
    next.id = 'continue-mistfang';
    next.textContent = '村へ向かう';
    next.onclick = () => location.assign('./mistfang/battle.html');
    document.getElementById('support').textContent = '';
    actions.append(next);
  }).observe(status, {childList: true, characterData: true, subtree: true});
}
