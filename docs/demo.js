'use strict';
// Demoen etterligner popupen i addon/bootstrap.js. Farger, ikoner og mål skal
// være de samme der og her.

const COLORS = [['Yellow', '#ffd400'], ['Red', '#ff6666'], ['Green', '#5fb236'], ['Blue', '#2ea8e5'], ['Purple', '#a28ae5'], ['Magenta', '#e56eee'], ['Orange', '#f19837'], ['Grey', '#aaaaaa']];
const ICONS = {
  highlight: 'M2,2L14,2L14,14L2,14L2,2ZM1,1L15,1L15,15L1,15L1,1ZM13,13L8.75,3L7.25,3L3,13L4.63,13L5.905,10L10.095,10L11.37,13L13,13ZM8,5.07L6.33,9L9.67,9L8,5.07Z',
  underline: 'M13,13L8.75,3L7.25,3L3,13L4.63,13L5.905,10L10.095,10L11.37,13L13,13ZM8,5.07L6.33,9L9.67,9L8,5.07ZM15,15L15,14L1,14L1,15L15,15Z',
};
const NAMES = { highlight: 'Highlight', underline: 'Underline' };
const icon = (mode) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS[mode]}"/></svg>`;

const row = (mode, tag) => `<div class="row"><span class="rowlabel">${icon(mode)}</span>` + COLORS.map(([name, hex]) =>
  tag === 'button'
    ? `<button type="button" class="sw" data-mode="${mode}" data-color="${hex}" style="--c:${hex}" title="${NAMES[mode]} – ${name}" aria-label="${NAMES[mode]}, ${name.toLowerCase()}">${icon(mode)}</button>`
    : `<span class="sw" data-mode="${mode}" style="--c:${hex}">${icon(mode)}</span>`).join('') + '</div>';

const $ = (id) => document.getElementById(id);
const paper = $('paper'), text = $('text'), popup = $('popup'), hint = $('hint'), controls = $('controls');
const original = text.innerHTML;
let range = null;

popup.innerHTML = row('highlight', 'button') + row('underline', 'button');
$('after').innerHTML = row('highlight') + row('underline');
$('after').dataset.style = 'alt2';
$('after').dataset.size = 'tablet';
$('builtin').innerHTML = '<div class="row">' + COLORS.map(([, hex]) => `<span class="sw" style="--c:${hex}"></span>`).join('') + `</div><div class="toggle"><span>${icon('highlight')}</span><span>${icon('underline')}</span></div>`;
$('builtin').dataset.size = 'tablet';

function place() {
  if (!range) return;
  const rects = range.getClientRects();
  if (!rects.length) return;
  const last = rects[rects.length - 1], box = paper.getBoundingClientRect();
  popup.hidden = false;
  popup.style.transform = '';
  const width = popup.offsetWidth, scale = Math.min(1, (box.width - 16) / width);
  const center = last.left + last.width / 2 - box.left;
  const left = Math.max(8, Math.min(center - width * scale / 2, box.width - width * scale - 8));
  popup.style.transform = `scale(${scale})`;
  popup.style.left = left + 'px';
  popup.style.top = last.bottom - box.top + 10 + 'px';
  popup.style.setProperty('--ax', Math.max(14, Math.min((center - left) / scale, width - 14)) + 'px');
}

function clearPending() {
  text.querySelectorAll('.pending').forEach((el) => el.classList.remove('pending'));
}

function close() {
  range = null;
  popup.hidden = true;
  clearPending();
}

// Pakker inn hver tekstnode for seg, slik at markeringen kan gå over avsnitt.
function annotate(mode, color) {
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) if (range.intersectsNode(walker.currentNode)) nodes.push(walker.currentNode);
  const { startContainer, startOffset, endContainer, endOffset } = range;
  for (const node of nodes) {
    const from = node === startContainer ? startOffset : 0;
    const to = node === endContainer ? endOffset : node.length;
    if (to <= from || !node.data.slice(from, to).trim()) continue;
    const part = document.createRange();
    part.setStart(node, from);
    part.setEnd(node, to);
    const mark = document.createElement('mark');
    mark.className = 'mark';
    mark.dataset.mode = mode;
    mark.style.setProperty('--c', color);
    part.surroundContents(mark);
  }
}

popup.addEventListener('mousedown', (e) => e.preventDefault());
popup.addEventListener('click', (e) => {
  const button = e.target.closest('.sw');
  if (!button || !range) return;
  annotate(button.dataset.mode, button.dataset.color);
  getSelection().removeAllRanges();
  close();
  hint.textContent = `${button.getAttribute('aria-label')}. That was one click. Select more text to try again.`;
});

let timer;
document.addEventListener('selectionchange', () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const r = sel.getRangeAt(0);
    if (!text.contains(r.startContainer) || !text.contains(r.endContainer)) return;
    clearPending();
    range = r.cloneRange();
    place();
  }, 200);
});
document.addEventListener('pointerdown', (e) => {
  if (!popup.contains(e.target) && !controls.contains(e.target)) close();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

function start() {
  getSelection().removeAllRanges();
  text.innerHTML = original;
  const first = $('first');
  first.classList.add('pending');
  range = document.createRange();
  range.selectNodeContents(first);
  hint.textContent = 'Choose a colour, or select any other text on the page above.';
  place();
}

function applyOptions() {
  const data = new FormData(controls);
  popup.dataset.style = data.get('style');
  popup.dataset.size = data.get('size');
  if (range) place(); else start();
}
controls.addEventListener('change', applyOptions);
$('reset').addEventListener('click', start);
addEventListener('resize', place);
applyOptions();
document.fonts.ready.then(place);
