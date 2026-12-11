/*
 * Context Clip - DOM to Markdown converter.
 * No dependencies. Works on real DOM nodes in the browser and on plain
 * objects with the same shape in Node (see tests/).
 */
(function (root) {
  'use strict';

  var SKIP = {
    SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, NAV: 1, FOOTER: 1, ASIDE: 1, FORM: 1,
    IFRAME: 1, SVG: 1, BUTTON: 1, TEMPLATE: 1, SELECT: 1, INPUT: 1,
    TEXTAREA: 1, DIALOG: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1
  };
  var BLOCK = {
    P: 1, DIV: 1, SECTION: 1, ARTICLE: 1, MAIN: 1, HEADER: 1, FIGURE: 1,
    FIGCAPTION: 1, DETAILS: 1, SUMMARY: 1, DL: 1, DT: 1, DD: 1, ADDRESS: 1
  };

  function tagOf(node) {
    return node && node.tagName ? String(node.tagName).toUpperCase() : '';
  }

  function attr(node, name) {
    return node.getAttribute ? node.getAttribute(name) : null;
  }

  function kids(node) {
    var list = node.childNodes || [];
    return Array.prototype.slice.call(list);
  }

  function isHidden(node) {
    return attr(node, 'aria-hidden') === 'true' || attr(node, 'hidden') !== null;
  }

  function children(node, ctx) {
    return kids(node).map(function (c) { return render(c, ctx); }).join('');
  }

  function inlineText(node, ctx) {
    return children(node, ctx).replace(/\s+/g, ' ').trim();
  }

  function absoluteUrl(node, name) {
    var value = node[name] || attr(node, name) || '';
    return /^https?:\/\//i.test(value) ? value : '';
  }

  function wrap(mark, text) {
    var inner = text.trim();
    if (!inner) return '';
    var lead = /^\s/.test(text) ? ' ' : '';
    var trail = /\s$/.test(text) ? ' ' : '';
    return lead + mark + inner + mark + trail;
  }

  function codeLanguage(pre) {
    var found = '';
    kids(pre).concat([pre]).forEach(function (n) {
      var cls = (n.getAttribute && n.getAttribute('class')) || '';
      var m = /(?:language|lang)-([A-Za-z0-9+#-]+)/.exec(cls);
      if (m && !found) found = m[1];
    });
    return found;
  }

  function list(node, ctx, ordered) {
    var n = 0;
    var out = [];
    kids(node).forEach(function (item) {
      if (tagOf(item) !== 'LI') return;
      n += 1;
      var marker = ordered ? n + '. ' : '- ';
      var body = children(item, { depth: ctx.depth + 1 })
        .replace(/\n{2,}/g, '\n')
        .trim()
        .replace(/\n/g, '\n' + new Array(marker.length + 1).join(' '));
      if (body) out.push(marker + body);
    });
    if (!out.length) return '';
    return ctx.depth > 0 ? '\n' + out.join('\n') + '\n' : '\n\n' + out.join('\n') + '\n\n';
  }

  function tableRows(node, acc) {
    kids(node).forEach(function (c) {
      var t = tagOf(c);
      if (t === 'TR') acc.push(c);
      else if (t === 'THEAD' || t === 'TBODY' || t === 'TFOOT') tableRows(c, acc);
    });
    return acc;
  }

  function table(node, ctx) {
    var rows = tableRows(node, []).map(function (tr) {
      return kids(tr)
        .filter(function (c) { return tagOf(c) === 'TD' || tagOf(c) === 'TH'; })
        .map(function (c) { return inlineText(c, ctx).replace(/\|/g, '\\|'); });
    }).filter(function (r) { return r.length; });
    if (!rows.length) return '';
    var width = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var line = function (cells) {
      var padded = cells.slice();
      while (padded.length < width) padded.push('');
      return '| ' + padded.join(' | ') + ' |';
    };
    var sep = [];
    for (var i = 0; i < width; i += 1) sep.push('---');
    var out = [line(rows[0]), line(sep)].concat(rows.slice(1).map(line));
    return '\n\n' + out.join('\n') + '\n\n';
  }

  function render(node, ctx) {
    if (!node) return '';
    if (node.nodeType === 3) {
      var raw = node.nodeValue !== undefined && node.nodeValue !== null
        ? node.nodeValue : (node.textContent || '');
      return raw.replace(/\s+/g, ' ');
    }
    if (node.nodeType !== 1 && node.nodeType !== 11 && node.nodeType !== 9) return '';
    var tag = tagOf(node);
    if (SKIP[tag]) return '';
    if (tag && isHidden(node)) return '';

    if (/^H[1-6]$/.test(tag)) {
      var title = inlineText(node, ctx);
      return title ? '\n\n' + new Array(Number(tag[1]) + 1).join('#') + ' ' + title + '\n\n' : '';
    }
    if (BLOCK[tag]) return '\n\n' + children(node, ctx) + '\n\n';

    switch (tag) {
      case 'BR': return '\n';
      case 'HR': return '\n\n---\n\n';
      case 'STRONG': case 'B': return wrap('**', children(node, ctx));
      case 'EM': case 'I': return wrap('*', children(node, ctx));
      case 'DEL': case 'S': return wrap('~~', children(node, ctx));
      case 'CODE': {
        var code = (node.textContent || '').trim();
        return code ? '`' + code + '`' : '';
      }
      case 'PRE': {
        var body = (node.textContent || '').replace(/\s+$/, '').replace(/^\n+/, '');
        return body ? '\n\n```' + codeLanguage(node) + '\n' + body + '\n```\n\n' : '';
      }
      case 'A': {
        var label = inlineText(node, ctx);
        var href = absoluteUrl(node, 'href');
        if (!label) return '';
        return href ? '[' + label + '](' + href + ')' : label;
      }
      case 'IMG': {
        var alt = (attr(node, 'alt') || '').trim();
        var src = absoluteUrl(node, 'src');
        return alt && src ? '![' + alt + '](' + src + ')' : '';
      }
      case 'UL': return list(node, ctx, false);
      case 'OL': return list(node, ctx, true);
      case 'BLOCKQUOTE': {
        var quote = tidy(children(node, ctx));
        return quote ? '\n\n' + quote.split('\n').map(function (l) {
          return l ? '> ' + l : '>';
        }).join('\n') + '\n\n' : '';
      }
      case 'TABLE': return table(node, ctx);
      default: return children(node, ctx);
    }
  }

  function tidy(text) {
    var inFence = false;
    return text
      .split('\n')
      .map(function (l) {
        var line = l.replace(/[ \t]+$/, '');
        var bare = line.replace(/^[ \t]+/, '');
        if (bare.indexOf('```') === 0) {
          inFence = !inFence;
          return line;
        }
        if (inFence) return line;
        // Keep indentation only where it means something: nested list items.
        return /^(-|\d+\.) /.test(bare) ? line : bare;
      })
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /** Convert a DOM node (or a node-shaped object) to Markdown. */
  function toMarkdown(node) {
    return tidy(render(node, { depth: 0 }));
  }

  /** Pick the element most likely to hold the page's main content. */
  function pickMain(doc) {
    var selectors = ['article', 'main', '[role="main"]'];
    for (var i = 0; i < selectors.length; i += 1) {
      var found = doc.querySelector(selectors[i]);
      if (found && (found.textContent || '').trim().length > 200) return found;
    }
    return doc.body;
  }

  /** Rough token estimate: about 4 characters per token for English text. */
  function estimateTokens(text) {
    return Math.ceil(String(text).length / 4);
  }

  function stats(text) {
    var words = String(text).trim().split(/\s+/).filter(Boolean).length;
    return { characters: String(text).length, words: words, tokens: estimateTokens(text) };
  }

  var api = {
    toMarkdown: toMarkdown,
    pickMain: pickMain,
    estimateTokens: estimateTokens,
    stats: stats
  };
  root.ContextClip = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
