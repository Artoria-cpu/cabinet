import { localize } from './i18n.js?v=c027-13';

// The printed and digital editions use the same full-resolution pair.
// Each strip is 1024 × 512. No runtime masking or extra layers are needed.
export const sheets = ['assets/plates.png', 'assets/plates-comparison-789.png'];
// x, y, horizontal and vertical radii within the displayed strip.
export const studies = [
  { title: '书房', spots: [
    [176,119,48,68], [205,384,65,24], [500,232,33,34],
    [305,145,15,46], [440,134,20,19], [688,270,39,18], [516,340,60,22]
  ] },
  { title: '摄影室', spots: [
    [467,139,27,42], [495,276,17,28], [877,278,21,16],
    [478,68,37,39], [802,201,24,26], [47,63,13,110],
    [862,64,11,51], [949,60,15,23]
  ] },
  { title: '档案桌', spots: [
    [165,115,31,31], [650,350,42,60], [467,462,26,22],
    [914,342,17,17], [775,104,45,44], [599,54,89,65],
    [970,57,40,49], [164,301,32,44], [557,451,39,38]
  ] }
];

export function matchSpot(round, x, y, padding = 0) {
  return studies[round].spots.findIndex(([cx,cy,rx,ry]) =>
    ((x-cx)/(rx+padding))**2 + ((y-cy)/(ry+padding))**2 <= 1);
}

const initial = () => ({ stage:'intro', round:0, found:[] });
const storageKey = 'cabinet-c017-study-v3';
let state = initial();
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey));
  if (saved?.stage === 'freed') saved.stage = 'release';
  if (saved?.stage === 'replaced') saved.stage = 'exchange';
  if (saved && studies[saved.round] && Array.isArray(saved.found) &&
      ['intro','compare','choice','portrait','connection','exchange','release'].includes(saved.stage)) state = saved;
} catch { /* Progress still works in memory when storage is unavailable. */ }

export function advanceStudy(current, action, hit) {
  const {stage,round,found} = current;
  if (stage === 'intro' && action === 'start') return {...initial(),stage:'compare'};
  if (stage === 'compare' && action === 'mark') {
    const total = studies[round].spots.length;
    if (!Number.isInteger(hit) || hit < 0 || hit >= total || found.includes(hit)) return current;
    const marks = [...found,hit];
    return {round,found:marks,stage:marks.length === total ? ['choice','connection','release'][round] : 'compare'};
  }
  if ((stage === 'choice' || stage === 'connection') && action === 'continue')
    return {stage:'compare',round:round+1,found:[]};
  const next = {
    choice: {volunteer:'portrait'},
    portrait: {back:'choice', photographed:'exchange'},
    exchange: {reset:'intro'}, release: {reset:'intro'}
  }[stage]?.[action];
  return next === 'intro' ? initial() : next ? {...current,stage:next} : current;
}

const button = (action, label, primary = true) =>
  `<button type="button" class="button${primary ? ' primary' : ''}" data-study="${action}">${label}</button>`;

const views = ['全图','左上','右上','左下','右下'];

function studyRecord(title, entries, actions, extra = '') {
  return `<div class="study-record">
    <h2 id="experiment-title" tabindex="-1">${title}</h2>
    <dl>${entries.map(([label, note]) => `<div><dt>${label}</dt><dd>${note}</dd></div>`).join('')}</dl>
    ${extra}<div class="study-actions">${actions}</div>
  </div>`;
}

function observationRecord() {
  const register = `<ol class="study-register">${studies.map(({title,spots}) =>
      `<li><span>${title}</span> <b>${spots.length}</b> <span>处差异</span></li>`).join('')}</ol>`;
  return studyRecord('模因效应观察记录', [
    ['观察结果', 'C-027 拍摄的照片带有模因效应。本馆曾收录几张较为特殊的照片，它们能使观察者与相机产生共鸣。'],
    ['触发条件', '当观察者比对同一场景的两张照片、寻找其中的差异时，共鸣便会逐渐产生。找出的差异越多，共鸣越强。'],
    ['初步共鸣', '找齐第一组照片中的差异后，观察者可以转移封印。此时须另备一张他人的单人照。原受困者获释，照片中的人将代其受困。'],
    ['完全共鸣', '找齐三组照片中的全部差异后，观察者与相机达到完全共鸣。此时可直接解除封印，救出受困者，无须他人替代。'],
    ['比对时机', '拍完四张新照片后，可在等待显影时依次比对以下三组馆藏照片。']
  ], button('start','开始影像比对'), register);
}

function studyConclusion(exchange) {
  const record = exchange ? [
    ['排列方法', '按连接图从左至右排列四张新照，逐一对齐接缝处的手指。替身照须单独留在相机旁，不参与排列。'],
    ['预期结果', '封印转移后，旧照中的人获释，替身照中的人代其受困。']
  ] : [
    ['影像所见', '档案桌上的三张肖像仍是原来的人。左上方信封的封蜡还在，印记却从鸢尾花变成了五角星。'],
    ['完全共鸣', '三组影像中的差异全部找出后，观察者与相机达到完全共鸣。此时可借助相连的四张新照，引入雕像中残存的魔力，直接解除封印。'],
    ['排列方法', '按连接图排列四张新照，使相邻画面中的手指相接。整组影像的一端须接触雕像，另一端须接触原位旧照。'],
    ['预期结果', '封印解除后，旧照中的人获释，无须他人替代。']
  ];
  return studyRecord(exchange ? '封印转移' : '档案桌 · 解除封印', record,
    '<a class="study-reference" href="#connection">查看照片连接图</a>' +
    button('reset','重新开始比对',false));
}

function comparison() {
  const {round,found} = state;
  const captions = ['实验前','实验后'];
  return `<div class="study-heading">
    <h2 id="experiment-title" tabindex="-1">${studies[round].title}</h2>
    <div class="study-count" role="status"><span>已找到</span> <strong>${found.length}</strong> / ${studies[round].spots.length}</div></div>
    <p class="study-guide">点任一张照片标记差异。选择区域可同时放大两张照片。</p>
    <div class="study-views" role="group" aria-label="放大区域">${views.map((label,i) =>
       `<button type="button" data-view="${i}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
    <div class="study-pair" aria-busy="true">${captions.map((label,side) => `
      <figure><figcaption>${label}</figcaption>
      <button type="button" class="study-photo" aria-label="${label}" aria-describedby="study-keys" disabled>
        <span class="study-print">
          <img alt="" draggable="false" src="${sheets[side]}" style="top:-${round*100}%">
          <span class="study-reticle" hidden></span>
        </span>
      </button></figure>`).join('')}</div>
    <p class="study-message" role="status">正在加载两张照片…</p>
    <p id="study-keys">用方向键移动准星，按回车键标记。</p>`;
}

function preparePair(root) {
  const pair = root.querySelector('.study-pair');
  const message = root.querySelector('.study-message');
  const ready = img => new Promise((resolve,reject) => {
    const check = () => img.naturalWidth === 1024 && img.naturalHeight === 1536 ? resolve() : reject();
    if (img.complete) return check();
    img.addEventListener('load',check,{once:true});
    img.addEventListener('error',reject,{once:true});
  });
  Promise.all(Array.from(pair.querySelectorAll('img'), ready)).then(() => {
    if (!pair.isConnected) return;
    pair.setAttribute('aria-busy','false');
    pair.querySelectorAll('.study-photo').forEach(photo => photo.disabled = false);
    message.textContent = '';
  }).catch(() => {
    if (!pair.isConnected) return;
    message.innerHTML = `<span>照片未能加载，请重试。</span> ${button('reload','重新加载照片',false)}`;
    localize(message);
  });
}

function markPair(root, id) {
  const [x,y,rx,ry] = studies[state.round].spots[id];
  root.querySelectorAll('.study-print').forEach(photo => {
    const ring = document.createElement('span');
    ring.className = 'study-ring';
    ring.style.cssText = `left:${x/10.24}%;top:${y/5.12}%;width:${2*(rx+3)/10.24}%;height:${2*(ry+3)/5.12}%`;
    photo.append(ring);
  });
}

export function bindExperiment(root, cameraNumber) {
  function save(next) {
    state = next;
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* In-memory play */ }
  }
  function render(move = false) {
    const {stage,round,found} = state;
    let content;
    switch(stage) {
      case 'intro':
        content = observationRecord();
        break;
      case 'compare':
        content = comparison();
        break;
      case 'choice':
        content = studyRecord('书房 · 肖像更替', [
          ['影像所见', '壁炉左侧的画框位置未变。框内原为一名男子的肖像，实验后换成了一名女子的肖像。'],
          ['初步共鸣', '在初步共鸣下，封印只能转移。若要救出原受困者，须另备一张他人的单人照作为替身照。'],
          ['复核附注', '若要在无人替代的情况下解除封印，可继续比对余下两组照片，直至与相机完全共鸣。']
        ], button('volunteer','查阅替身照记录',false) + button('continue','继续比对'));
        break;
      case 'portrait':
        content = studyRecord('替身照 · 拍摄记录', [
          ['适用条件', '替身照中的人将代替原受困者被封印。只有了解后果并自愿接受替换的人方可入镜。'],
          ['拍摄方法', '用即时成像相机另拍一张单人肖像，显影后将相纸单独留在相机旁。']
        ], button('back','返回书房记录',false) + button('photographed','查阅排列方法'));
        break;
      case 'connection':
        content = studyRecord('摄影室 · 影像间隔', [
          ['影像所见', '实验后，晾绳上从左数第二张照片消失了。相邻两张照片仍在原处，中间留有一张相纸的空位。'],
          ['复核附注', '相纸的相对位置可能影响影像之间的联系。复核四张新照时，须逐一检查相邻画面边缘的指尖是否对齐。']
        ], button('continue','比对档案桌影像'));
        break;
      case 'exchange':
      case 'release':
        content = studyConclusion(stage === 'exchange');
        break;
    }
    root.innerHTML = `<div class="study-index"><span>${cameraNumber}</span><span>影像比对实验</span><span>${stage === 'intro' ? '✧' : '0'+(round+1)+' / 03'}</span></div>${content}`;
    if (stage === 'compare') {
      found.forEach(id => markPair(root,id));
      preparePair(root);
    }
    localize(root);
    if (move) {
      root.querySelector('#experiment-title').focus({preventScroll:true});
      root.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function mark(photo, x, y) {
    const miss = root.querySelector('.study-message');
    const width = photo.querySelector('.study-print').getBoundingClientRect().width;
    const hit = matchSpot(state.round,x,y,Math.min(22,7*1024/width));
    const next = advanceStudy(state,'mark',hit);
    if (next === state) {
      miss.textContent = hit === -1 ? '此处未见差异。' : '此处差异已标记。';
      localize(miss);
      return;
    }
    save(next);
    markPair(root,hit);
    root.querySelector('.study-count strong').textContent = String(next.found.length);
    miss.textContent = '已在两张照片上标记。';
    localize(miss);
    if (next.stage !== 'compare') {
      root.querySelectorAll('.study-photo').forEach(el => el.disabled = true);
      // Keep the last circle visible briefly, and don't let a double tap choose a fate.
      setTimeout(() => { if (root.isConnected) render(true); }, 650);
    }
  }
  root.addEventListener('click', event => {
    const view = event.target.closest('[data-view]');
    if (view && state.stage === 'compare') {
      const index = Number(view.dataset.view);
      root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed',String(b === view)));
      const pair = root.querySelector('.study-pair');
      pair.style.setProperty('--zoom',index ? '1.75' : '1');
      pair.style.setProperty('--origin',`${[2,4].includes(index) ? 'right':'left'} ${index>2 ? 'bottom':'top'}`);
      pair.querySelectorAll('.study-reticle').forEach(cursor => {
        cursor.hidden = true;
        cursor.style.cssText = '';
        delete cursor.dataset.x;
        delete cursor.dataset.y;
      });
      return;
    }
    const action = event.target.closest('[data-study]')?.dataset.study;
    if (action === 'reload' && state.stage === 'compare') return render(true);
    if (action) {
      const next = advanceStudy(state, action);
      if (next !== state) { save(next); render(true); }
      return;
    }
    const photo = event.target.closest('.study-photo');
    if (!photo || photo.disabled || state.stage !== 'compare') return;
    if (event.detail === 0) {
      const cursor = photo.querySelector('.study-reticle');
      cursor.hidden = false;
      mark(photo, Number(cursor.dataset.x ?? 512), Number(cursor.dataset.y ?? 256));
    } else {
      const rect = photo.querySelector('.study-print').getBoundingClientRect();
      mark(photo, (event.clientX-rect.left)*1024/rect.width, (event.clientY-rect.top)*512/rect.height);
    }
  });
  root.addEventListener('keydown', event => {
    const photo = event.target.closest('.study-photo');
    const offset = {ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[event.key];
    if (!photo || !offset) return;
    event.preventDefault();
    const cursor = photo.querySelector('.study-reticle');
    cursor.hidden = false;
    const viewport = photo.getBoundingClientRect();
    const rect = cursor.parentElement.getBoundingClientRect();
    const scale = 1024 / rect.width;
    const left = (viewport.left-rect.left)*scale, top = (viewport.top-rect.top)*scale;
    const x = Math.max(left,Math.min(left+viewport.width*scale,Number(cursor.dataset.x ?? 512)+offset[0]));
    const y = Math.max(top,Math.min(top+viewport.height*scale,Number(cursor.dataset.y ?? 256)+offset[1]));
    cursor.dataset.x=x; cursor.dataset.y=y;
    cursor.style.cssText = `left:${x/10.24}%;top:${y/5.12}%`;
  });
  render();
}
