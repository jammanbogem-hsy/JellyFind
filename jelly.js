'use strict';
const get = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];

const motion = document.querySelector('.motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(paused) {
  document.documentElement.classList.toggle('paused', paused);
  document.documentElement.classList.toggle('animate', !paused);
  motion.title = paused ? '움직임 켜기' : '움직임 멈추기';
  motion.setAttribute('aria-label', motion.title);
  motion.querySelector('path').setAttribute('d', paused ? 'M8 5l10 7-10 7Z' : 'M8 6v12m8-12v12');
}
setMotion(reduced.matches);
motion.hidden = false;
motion.onclick = () => setMotion(!document.documentElement.classList.contains('paused'));
reduced.addEventListener('change', e => setMotion(e.matches));

let timer;
for (const button of all('[data-copy]')) {
  button.onclick = async () => {
    const prompt = get('prompt');
    const label = button.querySelector('span');
    clearTimeout(timer);
    for (const item of all('[data-copy] span')) item.textContent = '설치 프롬프트 복사';
    try {
      await navigator.clipboard.writeText(prompt.textContent);
      label.textContent = '복사 완료';
      get('status').textContent = '복사했어요. Mac에서 앱을 실행할 수 있는 AI 도구에 붙여넣으세요.';
    } catch {
      get('preview').open = true;
      prompt.focus();
      window.getSelection().selectAllChildren(prompt);
      prompt.scrollIntoView({block:'center'});
      get('status').textContent = '자동 복사가 차단됐어요. 선택된 내용을 직접 복사하세요.';
    }
    timer = setTimeout(() => {
      get('status').textContent = '';
      label.textContent = '설치 프롬프트 복사';
    }, 4300);
  };
}

const query = get('query');
const filters = all('.chips button');
const files = all('.file').map(row => ({
  row,
  label: row.querySelector('span'),
  name: row.querySelector('span').textContent
}));
let kind = '전체';
function initials(text) {
  return Array.from(text, char => {
    const n = char.charCodeAt(0) - 44032;
    return n >= 0 && n < 11172 ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(n / 588)] : char;
  }).join('');
}
function render() {
  const terms = query.value.normalize('NFC').toLowerCase().trim().split(/\s+/).filter(Boolean);
  let count = 0;
  for (const {row, label, name} of files) {
    const text = name.toLowerCase();
    const hits = new Set();
    const match = terms.every(term => {
      let start = text.indexOf(term);
      if (start < 0) start = initials(text).indexOf(term);
      if (start < 0) return false;
      for (let j = start; j < start + term.length; j++) hits.add(j);
      return true;
    });
    row.hidden = !match || (kind !== '전체' && kind !== row.dataset.kind);
    if (row.hidden) continue;
    count++;
    label.replaceChildren();
    for (let i = 0; i < name.length;) {
      const start = i++;
      while (i < name.length && hits.has(i) === hits.has(start)) i++;
      const group = document.createElement(hits.has(start) ? 'mark' : 'span');
      group.textContent = name.slice(start, i);
      label.append(group);
    }
  }
  get('count').textContent = '예시 파일 ' + count + '개';
  get('none').hidden = count !== 0;
  get('clear').style.visibility = query.value ? 'visible' : 'hidden';
  for (const chip of filters) chip.setAttribute('aria-pressed', String(chip.dataset.kind === kind));
}
function showExample(value) {
  query.value = value;
  kind = '전체';
  render();
}
for (const button of all('[data-try]')) button.onclick = () => showExample(button.dataset.try);
for (const chip of filters) chip.onclick = () => { kind = chip.dataset.kind; render(); };
get('clear').onclick = () => { query.value = ''; query.focus(); render(); };
get('reset').onclick = () => { showExample('ㅎㄱ'); query.focus(); query.select(); };
query.addEventListener('input', render);
render();
