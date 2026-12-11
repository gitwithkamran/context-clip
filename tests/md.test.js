'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { toMarkdown, pickMain, estimateTokens, stats } = require('../lib/md.js');

// Minimal node-shaped objects, enough for the converter.
function t(value) {
  return { nodeType: 3, nodeValue: value, textContent: value };
}
function el(tag, attrs, ...children) {
  const a = attrs || {};
  const node = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    childNodes: children.map((c) => (typeof c === 'string' ? t(c) : c)),
    getAttribute: (name) => (name in a ? a[name] : null),
    get textContent() {
      return this.childNodes.map((c) => c.textContent).join('');
    }
  };
  if (a.href) node.href = a.href;
  if (a.src) node.src = a.src;
  return node;
}

test('headings and paragraphs', () => {
  const dom = el('div', null, el('h1', null, 'Title'), el('p', null, 'Hello   world.'), el('h3', null, 'Sub'));
  assert.equal(toMarkdown(dom), '# Title\n\nHello world.\n\n### Sub');
});

test('bold, italic and inline code', () => {
  const dom = el('p', null, 'Use ', el('strong', null, 'git'), ' and ', el('em', null, 'care'), ' with ', el('code', null, 'push -f'), '.');
  assert.equal(toMarkdown(dom), 'Use **git** and *care* with `push -f`.');
});

test('links keep absolute URLs only', () => {
  const dom = el('p', null,
    el('a', { href: 'https://example.com/a' }, 'Docs'), ' ',
    el('a', { href: 'javascript:void(0)' }, 'Menu'));
  assert.equal(toMarkdown(dom), '[Docs](https://example.com/a) Menu');
});

test('images need alt text and an absolute source', () => {
  const dom = el('div', null,
    el('img', { alt: 'Chart', src: 'https://example.com/c.png' }),
    el('img', { src: 'https://example.com/decor.png' }));
  assert.equal(toMarkdown(dom), '![Chart](https://example.com/c.png)');
});

test('unordered and ordered lists', () => {
  const ul = el('ul', null, el('li', null, 'One'), el('li', null, 'Two'));
  const ol = el('ol', null, el('li', null, 'First'), el('li', null, 'Second'));
  assert.equal(toMarkdown(el('div', null, ul, ol)), '- One\n- Two\n\n1. First\n2. Second');
});

test('nested list is indented', () => {
  const dom = el('ul', null, el('li', null, 'Parent', el('ul', null, el('li', null, 'Child'))));
  assert.equal(toMarkdown(dom), '- Parent\n  - Child');
});

test('code block keeps whitespace and language', () => {
  const dom = el('pre', null, el('code', { class: 'language-python' }, 'def f():\n    return 1\n'));
  assert.equal(toMarkdown(dom), '```python\ndef f():\n    return 1\n```');
});

test('blockquote', () => {
  const dom = el('blockquote', null, el('p', null, 'Line one'), el('p', null, 'Line two'));
  assert.equal(toMarkdown(dom), '> Line one\n>\n> Line two');
});

test('table', () => {
  const dom = el('table', null,
    el('thead', null, el('tr', null, el('th', null, 'Name'), el('th', null, 'Use'))),
    el('tbody', null, el('tr', null, el('td', null, 'a|b'), el('td', null, 'pipe'))));
  assert.equal(toMarkdown(dom), '| Name | Use |\n| --- | --- |\n| a\\|b | pipe |');
});

test('page chrome, scripts and hidden nodes are dropped', () => {
  const dom = el('div', null,
    el('nav', null, 'Home About'),
    el('script', null, 'alert(1)'),
    el('p', { 'aria-hidden': 'true' }, 'Hidden'),
    el('p', null, 'Kept'),
    el('footer', null, 'Copyright'));
  assert.equal(toMarkdown(dom), 'Kept');
});

test('pickMain prefers a long article, else the body', () => {
  const article = { textContent: 'x'.repeat(300) };
  const body = { textContent: 'body' };
  assert.equal(pickMain({ querySelector: (s) => (s === 'article' ? article : null), body }), article);
  assert.equal(pickMain({ querySelector: () => null, body }), body);
  const short = { textContent: 'tiny' };
  assert.equal(pickMain({ querySelector: (s) => (s === 'article' ? short : null), body }), body);
});

test('token estimate and stats', () => {
  assert.equal(estimateTokens('abcdefgh'), 2);
  assert.equal(estimateTokens(''), 0);
  assert.deepEqual(stats('one two  three'), { characters: 14, words: 3, tokens: 4 });
});

test('list nested under a numbered item is indented to the marker width', () => {
  const dom = el('ol', null, el('li', null, 'Stage', el('ul', null, el('li', null, 'one file'))), el('li', null, 'Commit'));
  assert.equal(toMarkdown(dom), '1. Stage\n   - one file\n2. Commit');
});
