/* Brand rule — the word THERAPY is always set in the wordmark face.
 *
 * Copy written straight into a page carries this as a span. Copy that is
 * rendered from data (gift cards, studio cards, expertise pillars) is
 * interpolated as text, where a span can't survive, so the same span is
 * applied here instead: Marcellus, 400, 0.06em in the word, with the rest of
 * the sentence left exactly as it is. Text already in Marcellus is skipped,
 * so hand-written spans are untouched and re-runs are safe.
 */
(function () {
  var STYLE = "font-family:'Marcellus',serif;font-weight:400;letter-spacing:0.06em";
  var WORD = /THERAPY(?:\u2122|&trade;)?/g;
  var AFTER_PUNCTUATION = /^[.,:;!?\u2019']/;
  var SKIP = /^(SCRIPT|STYLE|TITLE|TEXTAREA|INPUT|NOSCRIPT)$/;
  var XHTML = 'http://www.w3.org/1999/xhtml';

  function isWordmark(el) {
    var f = (window.getComputedStyle(el).fontFamily || '').toLowerCase();
    return f.indexOf('marcellus') !== -1;
  }

  function wrapText(node) {
    var text = node.nodeValue;
    if (!text || text.indexOf('THERAPY') === -1) return false;
    var el = node.parentElement;
    if (!el || SKIP.test(el.tagName)) return false;
    if (el.namespaceURI !== XHTML) return false;
    if (isWordmark(el)) return false;

    WORD.lastIndex = 0;
    var frag = document.createDocumentFragment();
    var last = 0, match, found = false;
    while ((match = WORD.exec(text))) {
      found = true;
      if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
      var span = document.createElement('span');
      var next = text.charAt(match.index + match[0].length);
      span.setAttribute('style', STYLE + (AFTER_PUNCTUATION.test(next) ? ';margin-right:-0.06em' : ''));
      span.textContent = match[0];
      frag.appendChild(span);
      last = match.index + match[0].length;
    }
    if (!found) return false;
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
    return true;
  }

  function walk(root) {
    if (!root || !root.isConnected) return;
    if (root.nodeType === 3) { wrapText(root); return; }
    if (root.nodeType !== 1) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], node;
    while ((node = walker.nextNode())) nodes.push(node);
    for (var i = 0; i < nodes.length; i++) wrapText(nodes[i]);
  }

  var queued = [], timer = null;

  function flush() {
    timer = null;
    var batch = queued;
    queued = [];
    for (var i = 0; i < batch.length; i++) walk(batch[i]);
  }

  function queue(node) {
    if (!node || queued.indexOf(node) !== -1) return;
    queued.push(node);
    if (timer === null) timer = window.setTimeout(flush, 60);
  }

  function observe() {
    if (!window.MutationObserver) return;
    new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var m = mutations[i];
        if (m.type === 'characterData') { queue(m.target); continue; }
        for (var j = 0; j < m.addedNodes.length; j++) {
          var added = m.addedNodes[j];
          if (added.nodeType === 1 || added.nodeType === 3) queue(added);
        }
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function start() {
    walk(document.body);
    observe();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
