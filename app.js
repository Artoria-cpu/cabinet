import { SYMBOLS, recognize } from './recognizer.js?v=c027-13';
import { artifacts, clues } from './research-data.js?v=c027-13';
import { initLanguage, localize } from './i18n.js?v=c027-13';
import { bindExperiment } from './experiment.js?v=c027-13';
import { createFieldLog } from './field-log.js?v=c027-13';

const cameraNumber = artifacts.find(item => item.id === 'camera').number;
const fieldLog = createFieldLog(SYMBOLS.map(symbol => symbol.id), () => sessionStorage);

const $ = selector => document.querySelector(selector);
const escapeText = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let activeRecord = null;

$('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  $('#main').focus();
  $('#main').scrollIntoView();
});

function renderCatalogue() {
  $('#artifact-grid').innerHTML = artifacts.map(item => `
    <a class="artifact-card" href="#archive/${item.id}" aria-label="查阅${escapeText(item.name)}研究档案">
      <div class="artifact-plate">${item.image ? `<span class="artifact-image archival-photo"><img class="artifact-image-file" src="${escapeText(item.image)}" alt="${escapeText(item.name)}的馆藏图像"></span>` : `<span class="artifact-image" style="--pos:${item.position}" role="img" aria-label="${escapeText(item.name)}的馆藏图像"></span>`}<span class="plate-corner" aria-hidden="true"></span></div>
      <div class="artifact-card-meta"><span>藏品 ${escapeText(item.number)}</span><span aria-hidden="true">✧</span></div>
      <h3>${escapeText(item.name)}</h3>
      <p>${escapeText(item.summary)}</p>
      <span class="card-link">查阅研究档案</span>
    </a>`).join('');
  localize($('#artifact-grid'));
}

function progressMarkup() {
  return `<span class="log-count"><span>已解析符号</span> <b>${fieldLog.count} / ${fieldLog.total}</b>
    <span class="log-marks" aria-hidden="true">${Array.from({length:fieldLog.total}, (_,i) => `<i class="${i<fieldLog.count ? 'recorded' : ''}"></i>`).join('')}</span>
  </span>${fieldLog.complete ? '<span class="field-links"><a href="#connection">查看照片连接图</a><a href="#experiment">影像比对实验</a></span>' : ''}`;
}

function revealConnection() {
  if (!fieldLog.complete || $('#connection')) return;
  $('.camera-index').insertAdjacentHTML('beforeend','<a href="#connection">查看照片连接图</a><a href="#experiment">影像比对实验</a>');
  $('#trace').insertAdjacentHTML('afterend',`
    <section id="connection" class="study-note" aria-labelledby="rescue-diagram-title">
      <p class="study-order">门形　·　X　·　Z　·　△</p>
      ${rescueDiagram()}
    </section>
    <section id="experiment" class="experiment" aria-labelledby="experiment-title"></section>`);
  bindExperiment($('#experiment'), cameraNumber);
  localize($('#record-view'));
}

function traceMarkup(note) {
  return `<section id="trace" class="trace-section" aria-labelledby="trace-title">
    <div class="trace-heading"><p class="eyebrow">SEAL RECONSTRUCTION</p><h2 id="trace-title">封印逆向推算</h2></div>
    <aside class="keeper-note" aria-label="收藏家的手写批注">
      <svg class="keeper-clip" viewBox="0 0 28 68" fill="none" aria-hidden="true">
        <path id="note-clip" d="M5 15V12a10 10 0 0 1 20 0v42a8 8 0 0 1-16 0V22a4.6 4.6 0 1 1 9.2 0v27" stroke="#715030" stroke-width="3" stroke-linecap="round"/>
        <use href="#note-clip" stroke-linecap="round" style="stroke:#e3c17d;stroke-width:1px" transform="translate(-.45 -.35)"/>
      </svg>
      ${note.map(paragraph => `<p>${escapeText(paragraph)}</p>`).join('')}
      <span class="keeper-sign" lang="en" data-no-translate>Vesper<svg viewBox="0 0 166 25" aria-hidden="true"><path d="M5 18C40 9 108 3 152 6Q164 7 146 9C127 11 95 13 75 19" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg></span>
    </aside>
    <p class="trace-availability">解析四种符号后，即可查看照片连接图和影像比对实验。</p>
    <div class="field-progress" id="clue-progress" role="status" aria-atomic="true">${progressMarkup()}</div>
    <div class="trace-layout">
      <div class="drawing-panel">
        <div class="drawing-top"><span>符号绘制区</span><button type="button" id="mode-toggle" class="text-button">改用点阵描摹</button></div>
        <div class="drawing-surface" id="drawing-surface"><canvas id="sigil-canvas" width="600" height="400" aria-label="符号手绘区，使用鼠标或手指绘制；键盘用户可切换到点阵描摹"></canvas><div class="canvas-placeholder" id="canvas-placeholder"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 8H8v12m36-12h12v12M8 44v12h12m24 0h12V44M26 32h12M32 26v12"/></svg><p>在这里画出你找到的符号</p></div><div id="dot-grid" class="dot-grid" hidden role="group" aria-label="九点描摹网格"></div></div>
        <p class="drawing-help" id="drawing-help">请按原来的方向把符号画完整，笔顺不限。</p>
        <button type="button" class="text-button" id="new-stroke" hidden>另起一笔</button>
        <div class="drawing-actions"><button type="button" class="text-button" id="undo-drawing">撤回一笔</button><button type="button" class="text-button" id="clear-drawing">清空</button><button type="button" class="button primary" id="recognize">开始推算</button></div>
        <p class="recognition-status" id="recognition-status" role="status" aria-live="polite">等待绘制符号。</p>
      </div>
      <aside class="clue-panel" id="clue-panel" aria-live="polite" aria-atomic="true"><p class="eyebrow">RECONSTRUCTION</p><div class="unmatched-seal" aria-hidden="true">✧</div><h3>拍照提示</h3><p>识别出符号后，这里会显示这张照片的拍摄条件。</p><p class="clue-note">重画同一个符号可以复看结果，不会重复计数。</p></aside>
    </div>
  </section>`;
}

function fieldScene(id) {
  // Local coordinates match the photograph itself. The two image edges are x=0 and x=300.
  const statue = `<g class="field-statue">
    <path d="M13 155H86V164H13ZM20 164H79V180H20Z"/>
    <path d="M41 52L39 62Q25 64 28 82L25 111L31 116L38 86L40 97L36 148L31 154H47L52 111L60 146L58 154H75L70 147L66 104L61 89L64 74L74 93L92 94V85L80 81L71 65L57 61L56 52Z"/>
    <path d="M36 42Q32 29 39 27Q43 18 52 24Q64 20 65 35L61 39L63 49L56 54L44 54Z"/>
    <path class="hatching" d="M37 36Q39 26 47 32Q51 22 56 31Q64 28 62 36L55 34L51 40L47 36L46 47L40 50M55 41L58 40M57 44L59 46L56 46M38 66L45 71L58 64M33 70L30 94M39 79L47 81L59 76M41 98L51 103L65 100M43 106L39 144M62 108L66 140M20 159H79M26 169H72"/>
    <path d="M17 30V42M12 36H22M77 16V32M71 24H83M81 49V57M78 53H84"/>
  </g>`;
  const fountain = `<g class="field-backdrop">
    <path d="M18 146Q150 140 282 146L273 164H27ZM26 154H274M13 173H287M114 59H186Q179 76 150 76Q120 76 114 59ZM149 25V59M69 105H231Q220 128 150 128Q80 128 69 105ZM84 111H217"/>
    <path d="M146 51Q104 -5 83 70M148 46Q120 -13 115 38M154 51Q196 -5 217 70M152 46Q180 -13 185 38M121 62Q77 45 54 143M179 62Q223 45 246 143M101 114Q46 77 38 142M199 114Q254 77 262 142M79 112V136M85 117V142M92 119V134M221 112V136M215 117V142M208 119V134"/>
  </g>`;
  const gate = `<g class="field-backdrop">
    <path d="M22 180V23H278V180M17 22V15H283V22ZM15 175H285M36 175V30H264V175M148 30V175M152 30V175M29 32V166M271 32V166"/>
    ${[45,161].map(x => `<g transform="translate(${x} 39)"><rect width="94" height="56"/><rect x="5" y="5" width="84" height="46"/><path d="M47 7L72 28L47 49L22 28ZM0 64H94V127H0ZM5 69H89V122H5Z"/><circle cx="47" cy="28" r="8"/><circle cx="47" cy="95" r="17"/><circle cx="47" cy="91" r="5"/></g>`).join('')}
  </g>`;
  const group = `<g class="field-backdrop">
    ${[46,78,114,153,186].map((x,i) => `<g transform="translate(${x} ${[42,31,17,29,43][i]})">
      <ellipse cy="10" rx="9" ry="11"/><path d="M-4 20V24L-14 29L-17 53L-11 58L-7 41L-6 53L-14 ${[98,109,123,111,97][i]}H15L7 53L8 41L12 57L16 52L14 30L5 24V20M-10 32L7 49M-7 53L7 70M0 69L-5 93"/>
    </g>`).join('')}
    <path d="M22 140H206V148H22ZM27 148V162H202V148M17 162H211V170H17Z"/>
  </g><g data-old-photo="fixed" class="field-portrait">
    <path d="M207 41H279V145H207Z"/><path d="M215 50H271V126H215Z"/>
    <ellipse cx="243" cy="77" rx="11" ry="14"/><path d="M235 88L235 93Q219 96 219 125H267Q267 96 251 93V88M232 75Q236 56 254 74"/>
    <path class="hatching" d="M201 48L214 35L219 39L205 53ZM267 39L272 35L285 48L281 53ZM201 138L205 133L219 147L215 151ZM267 147L281 133L285 138L272 151Z"/>
  </g>`;
  return {gate:statue, cross:fountain, bridge:gate, return:group}[id];
}

function poseDrawing(id) {
  const left = id === 'gate' ? 92 : 0;
  const right = id === 'return' ? 207 : 300;
  const centre = (left+right)/2;
  const scale = (right-left)/300;
  const upright = scale === 1 ? 1 : .87;
  // The back view keeps the subject's own left hand on the viewer's left.
  const arm = `<path d="M-12 -17L-34 -13L-74 -8L-125 -5L-136 -9L-145 -8L-141 -4L-150 -3V2L-140 5L-127 5L-73 9L-29 8"/>
    <path class="hatching" d="M-149 -1L-140 0M-148 2L-141 3M-128 -4L-128 5M-72 -5L-75 2M-36 -12L-34 7"/>`;
  return `<rect class="field-paper" width="300" height="180"/>${fieldScene(id)}
    <g class="field-person" transform="translate(${centre} 90) scale(${scale} ${upright})">
      <path d="M-12 -32V-17L-34 -13L-28 30L-26 58L-31 ${89/upright}H31L26 58L28 30L34 -13L12 -17V-32Z"/>
      ${arm}<g transform="scale(-1 1)">${arm}</g>
      <path transform="scale(${upright/scale} 1)" d="M-18 -47Q-18 -69 0 -68Q19 -68 18 -47Q20 -45 17 -40L13 -32L8 -26L-8 -26L-15 -34L-18 -43Z"/>
      <path class="hatching" d="M-15 -48L-11 -39Q-2 -32 11 -38L16 -47M-13 -16Q0 -7 13 -16M-17 -15Q0 -1 17 -15M-24 0L-18 11M21 3L13 16M-25 46L-13 52M21 66L9 60M-15 -54Q-13 -62 -6 -63"/>
    </g>
    <g class="field-contacts">${[left,right].map(x => {
      const edge = x === 0 || x === 300;
      const dx = edge ? (x ? -7 : 7) : 0;
      return `${edge ? `<path d="M${x} 67V113"/>` : ''}<circle cx="${x+dx}" cy="90" r="12"/>`;
    }).join('')}</g>`;
}

function poseFigure(id) {
  return `<figure class="field-study">
    <svg viewBox="-8 -3 316 186" aria-hidden="true" class="field-drawing">${poseDrawing(id)}</svg>
    <figcaption><span>背面示意 · 红圈标出双手的位置</span><br>取景画面的边界就是成片的边缘。</figcaption>
  </figure>`;
}

function showClue(id) {
  const clue = clues[id];
  return `${sigil(id)}<p class="eyebrow">${cameraNumber} · RECONSTRUCTION</p>
    <h3>${escapeText(clue.name)}</h3>
    <p class="clue-location">${escapeText(clue.trace)}</p>
    <p class="clue-pose">${escapeText(clue.lead)}</p>
    ${poseFigure(id)}
    <h4>地点与取景角度</h4><p>${escapeText(clue.angle)}</p>
    <h4>拍摄要点</h4><ol>${clue.steps.map(step => `<li>${escapeText(step)}</li>`).join('')}</ol>
    <p class="clue-note">${escapeText(clue.note)}</p>
    <div class="clue-actions">${fieldLog.complete
      ? '<a class="button primary" href="#connection">查看照片连接图</a><a class="button" href="#experiment">影像比对实验</a>'
      : '<button type="button" class="button" id="next-symbol">描摹下一个符号</button>'}</div>`;
}

function rescueDiagram() {
  const shots = [
    ['gate', '魔法雕像', '左手扶雕像', '右手贴画面右缘'],
    ['cross', '喷泉', '左手贴画面左缘', '右手贴画面右缘'],
    ['bridge', '青铜大门', '左手贴画面左缘', '右手贴画面右缘'],
    ['return', '众人雕像', '左手贴画面左缘', '右手在原位扶住旧照']
  ];
  return `<figure class="rescue-diagram" aria-labelledby="rescue-diagram-title">
    <div class="diagram-heading">
      <div><p class="eyebrow">${cameraNumber} · CONNECTION STUDY</p><h3 id="rescue-diagram-title">四张新照片的连接示意</h3></div>
      <span>四个地点各拍一张，每张只拍一人</span>
    </div>
    <p class="diagram-condition"><strong>生效条件</strong> 每张照片须在推算出的地点，按示意图中的角度拍摄。图中人物背对镜头，红圈标出双手的位置。</p>
    <p class="diagram-scroll-hint">窄屏可左右滑动图示，查看完整连接顺序。</p>
    <div class="diagram-scroll" role="region" aria-label="四张新照片从左到右的排列顺序，可左右滚动" tabindex="0">
      <svg class="rescue-chain field-drawing" viewBox="0 0 1254 354" role="img" aria-labelledby="rescue-chain-title rescue-chain-desc">
        <title id="rescue-chain-title">四张新照片从魔法雕像连接至原位旧照片</title>
        <desc id="rescue-chain-desc">第一张在魔法雕像旁，左手扶雕像，右手贴画面右缘。第二张在喷泉前，第三张在青铜大门前，左右手分别贴画面的左右边缘。第四张在众人雕像前，左手贴画面左缘，右手在原位扶住被封印者的旧照。相邻照片的手指在接缝处对齐。</desc>
        ${shots.map(([id,site,left,right], i) => `<g data-new-photo="${i+1}" transform="translate(${12+i*310} 0)">
          <text class="diagram-subject" x="150" y="28" text-anchor="middle">${site}</text>
          <g transform="translate(0 47)">${poseDrawing(id)}</g>
          <path class="diagram-strip" d="M0 228V267H300V228"/>
          <text class="diagram-photo-label" x="150" y="253" text-anchor="middle">新照片 0${i+1}</text>
          <text class="diagram-caption" x="150" y="302" text-anchor="middle">${left}</text>
          <text class="diagram-caption" x="150" y="330" text-anchor="middle">${right}</text>
        </g>`).join('')}
      </svg>
    </div>
    <figcaption><strong>只排列四张新相纸。</strong> 相邻画面边缘的指尖须对齐。第四张须摄入受困者的旧照，原件应留在原位，不可取下或移动。</figcaption>
  </figure>`;
}

function renderRecord(item) {
  const index = artifacts.indexOf(item);
  const previous = artifacts[(index + artifacts.length - 1) % artifacts.length];
  const next = artifacts[(index + 1) % artifacts.length];
  const figure = item.image
    ? `<span class="archival-photo"><img class="record-image-file" src="${escapeText(item.image)}" alt="${escapeText(item.name)}的馆藏图像"></span>`
    : item.id === 'camera'
    ? `<img src="assets/camera-hero-v2.webp" alt="留影相机馆藏图像">`
    : `<div class="artifact-image" style="--pos:${item.position}" role="img" aria-label="${escapeText(item.name)}的馆藏图像"></div>`;
  $('#record-view').innerHTML = `<div class="record-paper wrap">
    <nav class="record-breadcrumb" aria-label="档案位置"><a href="#collection">藏品目录</a><span aria-hidden="true">/</span><span>${escapeText(item.number)}</span></nav>
    <header class="record-heading"><p class="eyebrow">CABINET RESEARCH PAPERS · ${escapeText(item.number)}</p><h1>${escapeText(item.name)}</h1><p class="record-subtitle">${escapeText(item.summary)}</p><span class="record-status">${escapeText(item.status)}</span></header>
    <section class="record-overview" aria-label="藏品资料"><figure class="record-figure">${figure}<figcaption>藏品图像 · ${escapeText(item.number)}</figcaption></figure><dl class="record-facts"><div><dt>档案编号</dt><dd>${escapeText(item.number)}</dd></div><div><dt>材质与形制</dt><dd>${escapeText(item.material)}</dd></div><div><dt>来源记录</dt><dd>${escapeText(item.source)}</dd></div><div><dt>研究状态</dt><dd>${escapeText(item.status)}</dd></div></dl></section>
    <section class="research-block"><h2>${item.id === 'camera' ? '异常能力' : '观察记录'}</h2><ol>${item.observations.map(text => `<li>${escapeText(text)}</li>`).join('')}</ol></section>
    ${item.id === 'camera'
      ? `<section class="research-block rescue-method"><h2>受困者解救记录</h2><ol>${(item.rescue || []).map(text => `<li>${escapeText(text)}</li>`).join('')}</ol><nav class="camera-index"><a href="#trace">画出符号，获取拍照提示</a></nav></section>`
      : `${item.procedure?.length ? `<section class="research-block"><h2>实验方法</h2><ol>${item.procedure.map(text => `<li>${escapeText(text)}</li>`).join('')}</ol></section>` : ''}${item.conclusion ? `<section class="research-block"><h2>阶段性结论</h2><p>${escapeText(item.conclusion)}</p></section>` : ''}`}
    ${item.annotation ? `<aside class="research-annotation"><span>保管与复核附注</span><p>${escapeText(item.annotation)}</p></aside>` : ''}
    ${item.id === 'camera' ? traceMarkup(item.keeperNote) : ''}
    <nav class="record-footer" aria-label="继续阅览"><a href="#archive/${previous.id}"><small>上一篇档案</small>${escapeText(previous.name)}</a><a href="#collection" class="return-catalogue">返回藏品目录</a><a href="#archive/${next.id}"><small>下一篇档案</small>${escapeText(next.name)}</a></nav>
  </div>`;
  if (item.id === 'camera') {
    bindTrace();
    revealConnection();
  }
  activeRecord = item.id;
  localize($('#record-view'));
}

function sigil(id) {
  const symbol = SYMBOLS.find(symbol => symbol.id === id);
  return `<svg class="clue-sigil" viewBox="-15 -15 130 130" aria-hidden="true">${symbol.strokes.map(stroke => `<path d="${stroke.map((point,index) => `${index ? 'L' : 'M'}${point[0] * 100} ${point[1] * 100}`).join(' ')}"/>`).join('')}</svg>`;
}

function bindTrace() {
  const trace = document.getElementById('trace');
  const $ = selector => trace.querySelector(selector);
  const canvas = $('#sigil-canvas');
  const ctx = canvas.getContext('2d');
  let strokes = [];
  let currentStroke = null;
  let activePointer = null;
  let dotMode = false;
  let dotStroke = null;
  const dots = [];
  const panel = $('#clue-panel');
  const emptyPanel = panel.innerHTML;

  function setStatus(text, type = '') {
    $('#recognition-status').textContent = text;
    $('#recognition-status').className = `recognition-status ${type}`;
    localize(trace);
  }
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = '#795132';
    ctx.fillStyle = '#795132';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      if (!stroke.length) continue;
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      for (const point of stroke.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
      if (stroke.length === 1) { ctx.beginPath();ctx.arc(...stroke[0],2.2,0,Math.PI*2);ctx.fill(); }
    }
    $('#canvas-placeholder').hidden = strokes.length > 0 || dotMode;
  }
  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return [Math.max(0,Math.min(600,(event.clientX-rect.left)*600/rect.width)),Math.max(0,Math.min(400,(event.clientY-rect.top)*400/rect.height))];
  }
  function beginInput() {
    if (!panel.querySelector('.clue-pose')) return;
    clearDrawing();
    setStatus('等待绘制符号。');
  }
  canvas.addEventListener('pointerdown', event => {
    if (dotMode || activePointer !== null || event.button > 0) return;
    event.preventDefault();
    beginInput();
    activePointer = event.pointerId;
    canvas.setPointerCapture(activePointer);
    currentStroke = [pointFromEvent(event)];
    strokes.push(currentStroke);
    draw();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointer || !currentStroke) return;
    const point = pointFromEvent(event), last = currentStroke.at(-1);
    if (Math.hypot(point[0]-last[0],point[1]-last[1]) > 1.5) { currentStroke.push(point);draw(); }
  });
  function endPointer(event) {
    if (event.pointerId !== activePointer) return;
    if (currentStroke && event.type === 'pointerup') currentStroke.push(pointFromEvent(event));
    currentStroke = null;
    activePointer = null;
    draw();
  }
  canvas.addEventListener('pointerup',endPointer);
  canvas.addEventListener('pointercancel',endPointer);
  canvas.addEventListener('lostpointercapture',endPointer);

  function clearDrawing() {
    panel.innerHTML = emptyPanel;
    strokes = [];
    dotStroke = null;
    currentStroke = null;
    activePointer = null;
    dots.forEach(dot => dot.classList.remove('selected'));
    draw();
  }
  $('#clear-drawing').addEventListener('click', () => { clearDrawing();setStatus('描摹区域已清空，可提交新的符号。'); });
  panel.addEventListener('click', event => {
    if (!event.target.closest('#next-symbol')) return;
    clearDrawing();
    setStatus('等待绘制符号。');
    (dotMode ? dots[0] : $('#mode-toggle')).focus({preventScroll:true});
    trace.scrollIntoView({block:'start'});
  });
  $('#undo-drawing').addEventListener('click', () => {
    panel.innerHTML = emptyPanel;
    if (dotMode && dotStroke?.length) {
      dotStroke.pop();
      if (!dotStroke.length) { strokes.pop();dotStroke = null; }
    } else { strokes.pop();dotStroke = null; }
    dots.forEach(dot => dot.classList.remove('selected'));
    draw();
    setStatus('已撤回，可继续描摹。');
  });
  const dotNames = ['左上','上中','右上','左中','中心','右中','左下','下中','右下'];
  for (const name of dotNames) {
    const button = document.createElement('button');
    button.className = 'dot-point';button.type = 'button';button.setAttribute('aria-label',name);
    button.addEventListener('click', () => {
      beginInput();
      const surface = $('#drawing-surface').getBoundingClientRect(), rect = button.getBoundingClientRect();
      const point = [(rect.left+rect.width/2-surface.left)*600/surface.width,(rect.top+rect.height/2-surface.top)*400/surface.height];
      if (!dotStroke) { dotStroke = [];strokes.push(dotStroke); }
      dotStroke.push(point);
      dots.forEach(dot => dot.classList.remove('selected'));
      button.classList.add('selected');
      draw();
    });
    dots.push(button);$('#dot-grid').append(button);
  }
  $('#new-stroke').addEventListener('click', () => {
    dotStroke = null;
    dots.forEach(dot => dot.classList.remove('selected'));
    setStatus('已抬笔。请选择下一笔的起点。');
  });
  $('#mode-toggle').addEventListener('click', () => {
    dotMode = !dotMode;
    clearDrawing();$('#dot-grid').hidden = !dotMode;
    $('#mode-toggle').textContent = dotMode ? '改用自由手绘' : '改用点阵描摹';
    $('#drawing-help').textContent = dotMode ? '依次点击各点连线；需要抬笔时，点击“另起一笔”。' : '请按原来的方向把符号画完整，笔顺不限。';
    $('#new-stroke').hidden = !dotMode;
    setStatus(dotMode ? '点阵支持鼠标、触屏，以及键盘 Tab / Enter 操作。' : '等待绘制符号。');
    draw();
  });
  $('#recognize').addEventListener('click', () => {
    const result = recognize(strokes);
    if (!result) {
      panel.innerHTML = emptyPanel;
      setStatus(strokes.length ? '无法辨认这个符号。请清空后按原来的方向重新画一遍。' : '请先在框内画出找到的符号，再点「开始推算」获取拍照提示。','error');
      return;
    }
    const firstVisit = fieldLog.record(result.id);
    panel.innerHTML = showClue(result.id);
    $('#clue-progress').innerHTML = progressMarkup();
    revealConnection();
    const message = !firstVisit ? '该符号已解析，再次显示原推算结果。'
      : fieldLog.complete ? '四种符号均已解析，可查看照片连接图和影像比对实验。' : '已识别符号，请查看拍照提示。';
    setStatus(message,'success');
    if (window.innerWidth < 761) $('#clue-panel').scrollIntoView({block:'start'});
  });
  draw();
}

function route() {
  let hash = location.hash.slice(1);
  if ((hash === 'connection' || hash === 'experiment') && !fieldLog.complete) {
    hash = 'trace';
    history.replaceState(null,'','#trace');
  }
  const cameraSection = ['trace','connection','experiment'].includes(hash);
  const id = cameraSection ? 'camera' : hash.startsWith('archive/') ? hash.slice(8) : null;
  const item = artifacts.find(item => item.id === id);
  $('#home-view').hidden = Boolean(item);
  $('#record-view').hidden = !item;
  document.body.classList.toggle('record-open',Boolean(item));
  if (item && activeRecord !== item.id) renderRecord(item);
  document.title = item ? `${item.number} ${item.name} · 未竟藏馆研究档案` : '未竟藏馆 · 奇物研究档案';
  localize();
  const section = ['about','collection','contact'].includes(hash) ? hash : 'hero';
  const target = cameraSection ? $(`#${hash}`) : item ? $('.record-heading') : $(`#${section}`);
  requestAnimationFrame(() => {
    if (!target?.isConnected) return;
    target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});
    if (cameraSection || (!item && section !== 'hero')) target.scrollIntoView({behavior:'instant'});
    else window.scrollTo({top:0,behavior:'instant'});
  });
}
window.addEventListener('hashchange',route);
initLanguage();
renderCatalogue();
route();
