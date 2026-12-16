import { artifacts, clues } from './research-data.js?v=c027-13';
import { artifactsEn, cluesEn } from './research-en.js?v=c027-13';
import { uiEnglish } from './ui-en.js?v=c027-13';

const englishLookup = new Map(Object.entries(uiEnglish));
const structuralFields = new Set(['id', 'number', 'position', 'image']);
function collectEnglish(chinese, english) {
  if (typeof chinese === 'string' && typeof english === 'string') {
    englishLookup.set(chinese, english);
  } else if (Array.isArray(chinese)) {
    chinese.forEach((value, index) => collectEnglish(value, english?.[index]));
  } else if (chinese && typeof chinese === 'object') {
    Object.entries(chinese).forEach(([key, value]) => {
      if (!structuralFields.has(key)) collectEnglish(value, english?.[key]);
    });
  }
}
collectEnglish(artifacts, artifactsEn);
collectEnglish(clues, cluesEn);
const appendixNumbers = { '一': '1', '二': '2', '三': '3', '四': '4' };

export function translateText(value, language = 'en') {
  if (language !== 'en' || !value.trim()) return value;
  const text = value.trim();
  let translated = englishLookup.get(text);
  const lookup = part => englishLookup.get(part) ?? part;
  if (translated === undefined) {
    const patterns = [
      [/^查阅(.+)研究档案$/, match => `Read the research file: ${lookup(match[1])}`],
      [/^(.+)的馆藏图像$/, match => `Collection image: ${lookup(match[1])}`],
      [/^(.+)馆藏图像$/, match => `Collection image: ${lookup(match[1])}`],
      [/^藏品图像 · (.+)$/, match => `Collection image · ${match[1]}`],
      [/^藏品 (.+)$/, match => `Object ${match[1]}`],
      [/^新照片 (\d+)$/, match => `New photo ${match[1]}`],
      [/^C-027 · 实验附录 ([一二三四])$/, match => `C-027 · Research addendum ${appendixNumbers[match[1]]}`],
      [/^匹配成功。已调出实验附录([一二三四])的拍摄与排列方法。$/, match => `Match found. Addendum ${appendixNumbers[match[1]]}: shooting and arrangement instructions.`],
      [/^(.+?) (.+) · 未竟藏馆研究档案$/, match => `${match[1]} ${lookup(match[2])} · The Unfinished Cabinet`]
    ];
    for (const [pattern, render] of patterns) {
      const match = text.match(pattern);
      if (match) { translated = render(match); break; }
    }
  }
  return translated === undefined ? value : value.replace(text, () => translated);
}

const languageKey = 'cabinet-ui-language';
let currentLanguage = 'en';
const originalTexts = new WeakMap();
const originalAttributes = new WeakMap();

function translateNode(node, sources) {
  let saved = originalTexts.get(node);
  if (!saved || node.nodeValue !== saved.rendered) saved = { source: sources?.get(node.nodeValue) ?? node.nodeValue };
  saved.rendered = translateText(saved.source, currentLanguage);
  if (node.nodeValue !== saved.rendered) node.nodeValue = saved.rendered;
  originalTexts.set(node, saved);
}

function translateAttribute(element, name, sources) {
  const value = element.getAttribute(name);
  if (value === null) return;
  const attributes = originalAttributes.get(element) || {};
  let saved = attributes[name];
  if (!saved || value !== saved.rendered) saved = { source: sources?.get(value) ?? value };
  saved.rendered = translateText(saved.source, currentLanguage);
  if (value !== saved.rendered) element.setAttribute(name, saved.rendered);
  attributes[name] = saved;
  originalAttributes.set(element, attributes);
}

// Translate existing nodes so switching languages preserves canvas strokes and results.
export function localize(root = document.body, sources) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => node.parentElement?.closest('script,style,noscript,[data-no-translate]')
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  while (walker.nextNode()) translateNode(walker.currentNode, sources);
  root.querySelectorAll('[aria-label],[alt],[title],[placeholder]').forEach(element => {
    if (!element.closest('[data-no-translate]')) {
      ['aria-label', 'alt', 'title', 'placeholder'].forEach(name => translateAttribute(element, name));
    }
  });
  const title = document.querySelector('title')?.firstChild;
  if (title) translateNode(title, sources);
  document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"]').forEach(element => translateAttribute(element, 'content', sources));
  document.documentElement.lang = currentLanguage === 'en' ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-language]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === currentLanguage));
  });
}

export function initLanguage() {
  try { currentLanguage = localStorage.getItem(languageKey) === 'zh' ? 'zh' : 'en'; } catch { currentLanguage = 'en'; }
  document.querySelectorAll('[data-language]').forEach(button => {
    button.addEventListener('click', () => {
      currentLanguage = button.dataset.language === 'en' ? 'en' : 'zh';
      try { localStorage.setItem(languageKey, currentLanguage); } catch { /* The switch also works when browser storage is unavailable. */ }
      localize();
    });
  });
  // Only the static opening page is authored in English. Seed its original
  // strings once so subsequent toggles also work for Chinese-rendered records.
  const homeSources = new Map(Object.entries(uiEnglish).map(([zh, en]) => [en, zh]));
  localize(document.body, homeSources);
}
