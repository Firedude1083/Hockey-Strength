/* Shared tools for the training sites.
   Adds: backup export and import, today's workout highlight, phone-friendly tables,
   a weight trend chart, progression suggestions, and home-screen install metadata.
   Configure each page with window.SITE_CONFIG before loading this file. */
(function () {
  var cfg = Object.assign({
    appName: 'Training Program',
    manifest: 'manifest.json',
    weightKey: null,
    chartAnchor: null,
    todayMap: {},
    progression: false,
    prefixes: ['hsp-', 'getfit-']
  }, window.SITE_CONFIG || {});

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch (e) { return []; }
  }

  function esc(value) {
    var d = document.createElement('div');
    d.textContent = value;
    return d.innerHTML;
  }

  var css = [
    '.st-box{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:1.2rem;margin-top:2rem}',
    '.st-box h3{margin-bottom:.4rem}',
    '.st-box p{font-size:.92rem;color:var(--muted);margin-bottom:.8rem}',
    '.st-box svg{width:100%;height:auto;display:block}',
    '.st-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}',
    '.st-btn{background:var(--surface-2);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:.5rem .9rem;cursor:pointer;font:inherit;font-size:.9rem}',
    '.st-btn.primary{background:var(--accent);border-color:var(--accent);color:#04111d;font-weight:700}',
    '.st-note{color:var(--accent-2);font-size:.9rem}',
    '.st-badge{display:inline-block;font-size:.7rem;background:var(--accent-2);color:#1a1200;border-radius:999px;padding:.05rem .45rem;font-weight:700;vertical-align:middle;margin-left:.3rem}',
    '.st-suggest{border-left:4px solid var(--accent-2);background:var(--surface);border-radius:var(--radius);padding:1rem 1.2rem;margin-bottom:1rem}',
    '.st-suggest h3{color:var(--accent-2);margin-bottom:.4rem}',
    '.st-suggest p{font-size:.92rem;color:var(--muted)}',
    '.st-suggest li{color:var(--text);font-size:.93rem;margin-left:1.1rem;margin-bottom:.3rem}',
    '@media (max-width:640px){',
    '  .table-wrap table{min-width:0!important}',
    '  .table-wrap thead{display:none}',
    '  .table-wrap tbody,.table-wrap tr,.table-wrap td{display:block;width:100%}',
    '  .table-wrap tr{border-bottom:1px solid var(--border);padding:.6rem .8rem}',
    '  .table-wrap td{border:none;padding:.3rem 0}',
    '  .table-wrap td[data-label]::before{content:attr(data-label);display:block;font-size:.7rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}',
    '  .table-wrap td.done-cell[data-label]::before{display:inline-block;margin-right:.5rem}',
    '  .table-wrap td.done-cell{display:flex;align-items:center;gap:.4rem}',
    '}'
  ].join('\n');

  function addStyles() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
  }

  function addInstallMeta() {
    var head = document.head;
    var manifest = document.createElement('link');
    manifest.rel = 'manifest';
    manifest.href = cfg.manifest;
    head.appendChild(manifest);

    var icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/svg+xml';
    icon.href = 'icon.svg';
    head.appendChild(icon);

    var theme = document.createElement('meta');
    theme.name = 'theme-color';
    theme.content = '#0b0f14';
    head.appendChild(theme);

    var capable = document.createElement('meta');
    capable.name = 'apple-mobile-web-app-capable';
    capable.content = 'yes';
    head.appendChild(capable);
  }

  // Put each column's header onto its cells so phones can show labels
  function labelTables() {
    document.querySelectorAll('.table-wrap table').forEach(function (table) {
      var heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) {
        return th.textContent.trim();
      });
      table.querySelectorAll('tbody tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) {
          if (heads[i]) td.setAttribute('data-label', heads[i]);
        });
      });
    });
  }

  // Backup box: export and import every saved log on this site
  function buildBackup() {
    var target = document.querySelector('footer .container') || document.body;
    var box = document.createElement('div');
    box.className = 'st-box';
    box.innerHTML =
      '<h3>Backup your data</h3>' +
      '<p>Your logs are saved only in this browser. Export a file now and then so you can restore it on another device, or after clearing your browser.</p>' +
      '<div class="st-row">' +
        '<button class="st-btn primary" type="button" data-st="export">Export backup</button>' +
        '<label class="st-btn" style="cursor:pointer">Import backup' +
          '<input type="file" accept="application/json" data-st="import" hidden>' +
        '</label>' +
        '<span class="st-note" data-st="msg"></span>' +
      '</div>';
    target.appendChild(box);

    var msg = box.querySelector('[data-st="msg"]');

    function collect() {
      var out = {};
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        var match = cfg.prefixes.some(function (p) { return key.indexOf(p) === 0; });
        if (match) out[key] = localStorage.getItem(key);
      }
      return out;
    }

    box.querySelector('[data-st="export"]').addEventListener('click', function () {
      var payload = { app: cfg.appName, exportedAt: new Date().toISOString(), data: collect() };
      var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = cfg.appName.toLowerCase().replace(/\s+/g, '-') + '-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      msg.textContent = 'Backup downloaded.';
    });

    box.querySelector('[data-st="import"]').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed;
        try { parsed = JSON.parse(reader.result); }
        catch (err) { msg.textContent = 'That file is not a valid backup.'; return; }
        var data = parsed && parsed.data;
        if (!data || typeof data !== 'object') {
          msg.textContent = 'That file is not a valid backup.';
          return;
        }
        var count = Object.keys(data).length;
        if (!confirm('Restore ' + count + ' saved items? This replaces matching data in this browser.')) return;
        Object.keys(data).forEach(function (key) {
          var match = cfg.prefixes.some(function (p) { return key.indexOf(p) === 0; });
          if (match && typeof data[key] === 'string') localStorage.setItem(key, data[key]);
        });
        location.reload();
      };
      reader.readAsText(file);
    });
  }

  // Jump to today's session if this site maps days to tabs
  function highlightToday() {
    var id = cfg.todayMap[new Date().getDay()];
    if (!id) return;
    var tab = document.querySelector('.tab[data-target="' + id + '"]');
    if (!tab) return;
    tab.click();
    tab.insertAdjacentHTML('beforeend', '<span class="st-badge">Today</span>');
  }

  // Weight trend chart drawn as inline SVG
  function drawChart() {
    if (!cfg.weightKey || !cfg.chartAnchor) return;
    var anchor = document.getElementById(cfg.chartAnchor);
    if (!anchor) return;

    var entries = read(cfg.weightKey)
      .filter(function (e) { return e.date && !isNaN(e.weight); })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });

    var box = document.createElement('div');
    box.className = 'st-box';
    box.style.marginTop = '0';
    box.style.marginBottom = '1rem';
    anchor.parentNode.insertBefore(box, anchor);

    if (entries.length < 2) {
      box.innerHTML = '<h3>Weight trend</h3><p>Add at least two weigh-ins to see the trend.</p>';
      return;
    }

    var W = 640, H = 220, P = 36;
    var vals = entries.map(function (e) { return e.weight; });
    var min = Math.min.apply(null, vals) - 2;
    var max = Math.max.apply(null, vals) + 2;
    var x = function (i) { return P + (i / (entries.length - 1)) * (W - 2 * P); };
    var y = function (v) { return H - P - ((v - min) / (max - min)) * (H - 2 * P); };

    var raw = vals.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var avg = vals.map(function (v, i) {
      var slice = vals.slice(Math.max(0, i - 2), i + 1);
      var mean = slice.reduce(function (a, b) { return a + b; }, 0) / slice.length;
      return x(i).toFixed(1) + ',' + y(mean).toFixed(1);
    }).join(' ');
    var dots = vals.map(function (v, i) {
      return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.5" fill="var(--accent)"/>';
    }).join('');

    box.innerHTML =
      '<h3>Weight trend</h3>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weight trend chart">' +
        '<line x1="' + P + '" y1="' + (H - P) + '" x2="' + (W - P) + '" y2="' + (H - P) + '" stroke="var(--border)"/>' +
        '<text x="4" y="' + (y(max - 2) + 4) + '" fill="var(--muted)" font-size="12">' + (max - 2).toFixed(0) + '</text>' +
        '<text x="4" y="' + (y(min + 2) + 4) + '" fill="var(--muted)" font-size="12">' + (min + 2).toFixed(0) + '</text>' +
        '<polyline points="' + raw + '" fill="none" stroke="var(--muted)" stroke-width="1.5" opacity="0.5"/>' +
        '<polyline points="' + avg + '" fill="none" stroke="var(--accent)" stroke-width="3"/>' +
        dots +
      '</svg>' +
      '<p style="font-size:.85rem;margin-top:.5rem">Faint line: each weigh-in. Bright line: 3-point average. Values are in pounds.</p>';
  }

  // Suggest load increases when the same exercise was completed with details in the last two sessions of a day
  function progressionBox() {
    if (!cfg.progression) return;
    var anchor = document.getElementById('history-list');
    if (!anchor) return;
    var old = document.getElementById('st-suggest');
    if (old) old.remove();

    var log = read('hsp-workout-log').slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var byDay = {};
    log.forEach(function (entry) {
      byDay[entry.day] = byDay[entry.day] || [];
      byDay[entry.day].push(entry);
    });

    var items = [];
    Object.keys(byDay).forEach(function (day) {
      var last = byDay[day].slice(0, 2);
      if (last.length < 2) return;
      last[0].exercises.forEach(function (ex) {
        var hits = last.map(function (en) {
          return en.exercises.find(function (x) { return x.name === ex.name; });
        });
        var ready = hits.every(function (h) { return h && h.done && h.detail; });
        if (ready) items.push(day + ': ' + ex.name);
      });
    });

    var box = document.createElement('div');
    box.id = 'st-suggest';
    box.className = 'st-suggest';
    box.innerHTML = items.length
      ? '<h3>Ready to progress</h3>' +
        '<p>You completed these with logged details in your last two sessions. If your form held, add 2.5 to 5 lb next time:</p>' +
        '<ul>' + items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'
      : '<h3>Progression</h3>' +
        '<p>No suggestions yet. Log the same exercise with weights in two sessions and it will show here when you are ready to add load.</p>';
    anchor.parentNode.insertBefore(box, anchor);
  }

  function init() {
    addStyles();
    addInstallMeta();
    labelTables();
    buildBackup();
    drawChart();
    highlightToday();
    progressionBox();
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-save]')) {
        setTimeout(progressionBox, 100);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
