// Interactive behaviour for the project page.
document.addEventListener('DOMContentLoaded', function () {

  // ---------- Pipeline: highlight the module under the cursor ----------
  var pipeline = document.getElementById('pipeline');
  var spot = pipeline ? pipeline.querySelector('.pipeline-spot') : null;
  var cards = document.querySelectorAll('.module-card[data-from]');

  function showModule(card) {
    var from = parseFloat(card.dataset.from);
    var to = parseFloat(card.dataset.to);
    spot.style.left = (from * 100) + '%';
    spot.style.width = ((to - from) * 100) + '%';
    pipeline.classList.add('is-focused');
    cards.forEach(function (c) { c.classList.toggle('is-active', c === card); });
  }

  function clearModule() {
    pipeline.classList.remove('is-focused');
    cards.forEach(function (c) { c.classList.remove('is-active'); });
  }

  if (spot) {
    cards.forEach(function (card) {
      card.addEventListener('mouseenter', function () { showModule(card); });
      card.addEventListener('mouseleave', clearModule);
      card.addEventListener('focus', function () { showModule(card); });
      card.addEventListener('blur', clearModule);
      // Touch screens: tap toggles the highlight.
      card.addEventListener('click', function () {
        if (card.classList.contains('is-active') && !card.matches(':hover')) {
          clearModule();
        } else {
          showModule(card);
        }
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

  // ---------- Section navigation: mark the section in view ----------
  var navLinks = document.querySelectorAll('.section-nav a');
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && byId[entry.target.id]) {
          navLinks.forEach(function (a) { a.classList.remove('is-current'); });
          byId[entry.target.id].classList.add('is-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }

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
