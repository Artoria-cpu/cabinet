import { localize } from './i18n.js?v=c017-4';

// Each pair occupies one 1024 × 512 strip of the two contact sheets.
const plates = ['assets/plates.png', 'assets/plates-after.png'];
export const studies = [
  { title: '书房', spots: [
    [175,122,57,65], [205,410,66,42], [500,232,42,41],
    [740,159,22,51], [920,185,73,123]
  ] },
  { title: '摄影室', spots: [
    [289,194,32,34], [375,452,73,54], [468,142,27,41],
    [520,280,38,48], [877,274,42,29], [1001,48,26,46]
  ] },
  { title: '档案桌', spots: [
    [165,115,40,40], [68,454,75,54], [481,241,76,141],
    [593,51,87,50], [775,106,57,52], [557,451,39,38],
    [929,238,78,34], [891,282,56,27], [854,198,26,36]
  ] }
];

// The watch chain bends across the desk. Its three hit regions count as one find.
const spotId = (round, index) => round === 2 && index >= 6 ? 6 : index;
export function matchSpot(round, x, y, padding = 0) {
  const index = studies[round].spots.findIndex(([cx,cy,rx,ry]) =>
    ((x-cx)/(rx+padding))**2 + ((y-cy)/(ry+padding))**2 <= 1);
  return spotId(round, index);
}

const initial = () => ({ stage:'intro', round:0, found:[] });
const storageKey = 'cabinet-c017-study-v2';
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
    if (!Number.isInteger(hit) || hit < 0 || hit >= 5 + round || found.includes(hit)) return current;
    const marks = [...found,hit];
    return {round,found:marks,stage:marks.length === 5+round ? ['choice','connection','release'][round] : 'compare'};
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

function studyRecord(title, entries, actions) {
  return `<div class="study-record">
    <h2 id="experiment-title" tabindex="-1">${title}</h2>
    <dl>${entries.map(([label, note]) => `<div><dt>${label}</dt><dd>${note}</dd></div>`).join('')}</dl>
    <div class="study-actions">${actions}</div>
  </div>`;
}

function observationRecord() {
  return studyRecord('模因效应观察记录', [
    ['观察结果', '数名阅览者在比对影像后报告，自己已掌握留影相机的部分操作方法，却无法回忆何时学会了这些操作。'],
    ['触发条件', '单独阅览照片时，未观察到上述现象。只有当阅览者亲自比对同一场景在实验前后的两张照片，逐一辨认并标记全部差异后，效应才会出现。'],
    ['初步推断', '有关相机操作的知识可能随影像一同保存，并在辨认差异时进入阅览者的潜意识。本档案将此现象暂称为「模因效应」。'],
    ['复核时机', '按原记录，四张新照拍摄完毕后，可在相纸显影期间依次比对以下三组馆藏影像。']
  ], button('start','开始影像比对'));
}

function studyConclusion(exchange) {
  const record = exchange ? [
    ['排列方法', '按连接图从左至右排列四张新照，逐一对齐接缝处的手指。替身照须单独留在相机旁，不参与排列。'],
    ['预期结果', '若封印转移至替身照，旧照中的受困者或可脱身。替身照中的人将代受封印。']
  ] : [
    ['影像所见', '档案桌中央的肖像发生了更替，两侧肖像未见变化。左上方信封上的封蜡也已消失。'],
    ['工作假说', '封蜡的消失提示了另一种可能。若雕像中残留的魔力足够充沛，或可借相连的影像解除封印，无须另取替身。'],
    ['排列方法', '按连接图排列四张新照，使相邻画面中的手指相接。整组影像的一端须接触雕像，另一端须接触原位旧照。'],
    ['预期结果', '若上述假说成立，旧照中的受困者可脱离封印，其他入镜者也无须代其受困。']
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
    <div class="study-count" role="status"><span>已找到</span> <strong>${found.length}</strong> / ${5+round}</div></div>
    <p class="study-guide">逐一标记两张档案照片中的差异。可在任一张照片上点选。</p>
    <div class="study-pair">${plates.map((src,side) => `
      <figure><figcaption>${captions[side]}</figcaption>
      <button type="button" class="study-photo" aria-label="${captions[side]}" aria-describedby="study-keys">
        <img alt="" draggable="false" src="${src}" style="top:-${round*100}%">
        <span class="study-reticle" hidden></span>
      </button></figure>`).join('')}</div>
    <p class="study-message" role="status"></p>
    <p id="study-keys">用方向键移动准星，按回车键标记。</p>`;
}

function markPair(root, id) {
  const [x,y,rx,ry] = studies[state.round].spots[id];
  root.querySelectorAll('.study-photo').forEach(photo => {
    const ring = document.createElement('span');
    ring.className = 'study-ring';
    const chain = state.round === 2 && id === 6;
    ring.style.cssText = `left:${(chain ? 924:x)/10.24}%;top:${(chain ? 251:y)/5.12}%;width:${2*(chain ? 96:rx)/10.24}%;height:${2*(chain ? 70:ry)/5.12}%`;
    photo.append(ring);
  });
}

export function bindExperiment(root) {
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
          ['工作假说', '封印或可由一人转移至另一人。若另拍一张单人肖像作为替身照，原受困者或可脱身，但新入镜者将代其受困。'],
          ['复核附注', '仅凭这一组照片，尚不能断定解封必须有人替代。另有两组影像可供比对。']
        ], button('volunteer','查阅替身照记录',false) + button('continue','继续比对'));
        break;
      case 'portrait':
        content = studyRecord('替身照 · 拍摄记录', [
          ['适用条件', '此法可能使替身照中的人受困。仅可由知悉风险并自愿接受替换的人单独入镜。'],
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
    root.innerHTML = `<div class="study-index"><span>C–017</span><span>影像比对实验</span><span>${stage === 'intro' ? '✧' : '0'+(round+1)+' / 03'}</span></div>${content}`;
    if (stage === 'compare') found.forEach(id => markPair(root,id));
    localize(root);
    if (move) {
      root.querySelector('#experiment-title').focus({preventScroll:true});
      root.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  function mark(photo, x, y) {
    const miss = root.querySelector('.study-message');
    const hit = matchSpot(state.round,x,y,Math.min(21,7*1024/photo.clientWidth));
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
    const action = event.target.closest('[data-study]')?.dataset.study;
    if (action) {
      const next = advanceStudy(state, action);
      if (next !== state) { save(next); render(true); }
      return;
    }
    const photo = event.target.closest('.study-photo');
    if (!photo || state.stage !== 'compare') return;
    if (event.detail === 0) {
      const cursor = photo.querySelector('.study-reticle');
      cursor.hidden = false;
      mark(photo, Number(cursor.dataset.x ?? 512), Number(cursor.dataset.y ?? 256));
    } else {
      const rect = photo.getBoundingClientRect();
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
    const x = Math.max(0,Math.min(1024,Number(cursor.dataset.x ?? 512)+offset[0]));
    const y = Math.max(0,Math.min(512,Number(cursor.dataset.y ?? 256)+offset[1]));
    cursor.dataset.x=x; cursor.dataset.y=y;
    cursor.style.cssText = `left:${x/10.24}%;top:${y/5.12}%`;
  });
  render();
}
