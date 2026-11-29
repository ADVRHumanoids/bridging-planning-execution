// Interactive behaviour for the project page.
document.addEventListener('DOMContentLoaded', function () {

  // ---------- Pipeline: highlight modules ----------
  // Hovering a card previews its module; clicking pins it (several can be
  // pinned at once). Clicking a pinned card unpins it, and pinning the last
  // remaining card clears everything back to the normal view.
  var pipeline = document.getElementById('pipeline');
  var layer = pipeline ? pipeline.querySelector('.pipeline-layer') : null;
  var cards = Array.prototype.slice.call(document.querySelectorAll('.module-card[data-from]'));
  var hovered = null;

  function band(cls, from, to) {
    var el = document.createElement('div');
    el.className = cls;
    el.style.left = (from * 100) + '%';
    el.style.width = ((to - from) * 100) + '%';
    layer.appendChild(el);
  }

  function render() {
    var lit = cards.filter(function (c) {
      return c === hovered || c.classList.contains('is-selected');
    });
    cards.forEach(function (c) { c.classList.toggle('is-active', c === hovered); });
    if (!lit.length) {
      pipeline.classList.remove('is-focused');
      return;
    }
    var spans = lit.map(function (c) {
      return [parseFloat(c.dataset.from), parseFloat(c.dataset.to)];
    }).sort(function (x, y) { return x[0] - y[0]; });

    layer.innerHTML = '';
    var cursor = 0;
    spans.forEach(function (sp) {
      if (sp[0] > cursor) band('pipeline-shade', cursor, sp[0]);
      band('pipeline-outline', sp[0], sp[1]);
      cursor = Math.max(cursor, sp[1]);
    });
    if (cursor < 1) band('pipeline-shade', cursor, 1);
    pipeline.classList.add('is-focused');
  }

  function toggle(card) {
    card.classList.toggle('is-selected');
    var allSelected = cards.every(function (c) { return c.classList.contains('is-selected'); });
    if (allSelected) {
      cards.forEach(function (c) { c.classList.remove('is-selected'); });
      hovered = null;
    }
    card.setAttribute('aria-pressed', card.classList.contains('is-selected'));
    render();
  }

  if (layer) {
    var hoverCapable = window.matchMedia('(hover: hover)').matches;
    cards.forEach(function (card) {
      card.setAttribute('role', 'button');
      card.setAttribute('aria-pressed', 'false');
      if (hoverCapable) {
        card.addEventListener('mouseenter', function () { hovered = card; render(); });
        card.addEventListener('mouseleave', function () { hovered = null; render(); });
      }
      card.addEventListener('click', function () { toggle(card); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(card); }
      });
    });
  }

  // ---------- Scenario filter ----------
  var filterButtons = document.querySelectorAll('.filter-btn');
  var scenarioCards = document.querySelectorAll('.scenario-card');

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.dataset.filter;
      filterButtons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      scenarioCards.forEach(function (card) {
        var visible = filter === 'all' || card.classList.contains(filter);
        card.classList.toggle('is-filtered-out', !visible);
      });
    });
  });

  // ---------- BibTeX copy button ----------
  var copyBtn = document.getElementById('copy-bibtex');
  var code = document.getElementById('bibtex-code');
  if (copyBtn && code) {
    copyBtn.addEventListener('click', function () {
      var label = copyBtn.querySelector('.copy-label');
      var done = function () {
        label.textContent = 'Copied!';
        copyBtn.classList.add('is-copied');
        setTimeout(function () {
          label.textContent = 'Copy';
          copyBtn.classList.remove('is-copied');
        }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(code.textContent).then(done);
      } else {
        var range = document.createRange();
        range.selectNodeContents(code);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        try { document.execCommand('copy'); done(); } catch (e) { /* leave text selected */ }
        sel.removeAllRanges();
      }
    });
  }
});
