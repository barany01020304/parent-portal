(function(){
  "use strict";

  /* stylesheet for the school logo and the optional visitor-tracking config */
  (function(){
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = 'logo.css';
    document.head.appendChild(l);
    var t = document.createElement('script');
    t.src = 'track.js'; t.async = true;
    document.head.appendChild(t);
    var st = document.createElement('style');
    st.textContent = '.schoolname{text-align:center;font-size:12.5px;font-weight:700;color:#21594d;margin:0 0 10px}' +
      '.points{margin:4px 0 0;padding-inline-start:16px}' +
      '.points li{margin-block-start:3px}';
    document.head.appendChild(st);
  })();

  var SHEET_ID = "1s5oEIVMAXZlE7ybPtlSG6cATIg3do1-87SUSe-lm9z0";
  var CLASSES_SHEET = "الفصول";
  var DEFAULT_DATA_SHEET = "البيانات";
  var SCHOOL_SHEET = "بيانات المدرسة";
  var UPDATED_LABEL = "٢٨ ديسمبر ٢٠٢٦";
  var TERM_LABEL = "الفصل الدراسي الأول";
  var SCHOOL_LABEL = "";

  var PATHS = {
    cap: ['M2 10 12 5l10 5-10 5L2 10Z','M6 12v5c3.5 2.6 8.5 2.6 12 0v-5','M22 10v6'],
    device: ['M4 4h16a1 1 0 0 1 1 1v11H3V5a1 1 0 0 1 1-1Z','M2 20h20','M10 8l-2 2 2 2','m14 8 2 2-2 2'],
    math: ['M4 4h16v16H4z','M7 9h4','M9 7v4','M13 15h4','M13 17h4'],
    book: ['M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13'],
    flask: ['M9 3h6','M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3'],
    palette: ['M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4 2 2 0 0 1 2-2h3a2 2 0 0 0 2-2 9 9 0 0 0-9-10Z','M8 9h.01','M12 7h.01','M16 9h.01'],
    ball: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z','M4 9c4 2 12 2 16 0','M4 15c4-2 12-2 16 0'],
    lock: ['M6 11h12v9H6z','M8 11V8a4 4 0 0 1 8 0v3','M12 15v1'],
    calendar: ['M4 6h16v14H4z','M4 10h16','M8 4v4','M16 4v4'],
    search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z','m16.5 16.5 4 4']
  };
  function icon(name, size){
    size = size || 20;
    var d = PATHS[name] || PATHS.book;
    return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      d.map(function(p){return '<path d="'+p+'"/>';}).join('') + '</svg>';
  }
  function starsSVG(n){
    var out = '<div class="stars" role="img" aria-label="'+n+' من 10">';
    for(var i=0;i<10;i++){
      out += '<svg width="17" height="17" viewBox="0 0 24 24" class="'+(i<n?'full':'empty')+'" aria-hidden="true"><path d="m12 2.6 2.8 5.7 6.3.9-4.55 4.45 1.07 6.27-5.62-2.95-5.62 2.95 1.07-6.27L2.9 9.2l6.3-.9L12 2.6Z" stroke-width="1.45" stroke-linejoin="round"/></svg>';
    }
    return out + '</div>';
  }

  var AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function arabicNum(n){
    return String(n).split('').map(function(ch){ return /\d/.test(ch) ? AR_DIGITS[+ch] : ch; }).join('');
  }
  function toLatinDigits(s){
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function(ch){ return String(ch.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function(ch){ return String(ch.charCodeAt(0) - 0x06F0); });
  }
  function digitsOnly(s){ return toLatinDigits(s).replace(/\D/g, ''); }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  /* ---------- reading the public sheet ---------- */
  function gvizUrl(sheetName, range){
    var u = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:json&sheet=' +
            encodeURIComponent(sheetName) + '&headers=1&_=' + Date.now();
    if (range) u += '&range=' + encodeURIComponent(range);
    return u;
  }
  function parseGvizText(text){
    var i = text.indexOf('{');
    var j = text.lastIndexOf('}');
    if (i < 0 || j <= i) throw new Error('bad payload');
    return JSON.parse(text.slice(i, j + 1));
  }
  function gvizJsonp(sheetName, range){
    return new Promise(function(resolve, reject){
      var cb = '__gviz_cb_' + Math.random().toString(36).slice(2,9);
      var done = false;
      var timer = setTimeout(function(){ finish(); reject(new Error('timeout')); }, 20000);
      function finish(){
        if (done) return; done = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch(e){ window[cb] = undefined; }
      }
      window[cb] = function(resp){ finish(); resolve(resp); };
      var s = document.createElement('script');
      s.src = gvizUrl(sheetName, range).replace('tqx=out:json', 'tqx=out:json;responseHandler=' + cb);
      s.onerror = function(){ finish(); reject(new Error('network')); };
      document.head.appendChild(s);
    });
  }
  function gviz(sheetName, range){
    return fetch(gvizUrl(sheetName, range), { mode: 'cors', cache: 'no-store', credentials: 'omit' })
      .then(function(res){
        if (!res.ok) throw new Error('http ' + res.status);
        return res.text();
      })
      .then(parseGvizText)
      .catch(function(){ return gvizJsonp(sheetName, range); });
  }
  function tableOf(resp){
    var t = (resp && resp.table) || {};
    var cols = t.cols || [];
    var labels = cols.map(function(c){ return (c && (c.label != null ? c.label : c.id)) || ''; });
    var rows = (t.rows || []).map(function(r){
      return (r.c || []).map(function(cell){
        if (!cell) return '';
        if (cell.v === null || cell.v === undefined) return cell.f == null ? '' : String(cell.f);
        return cell.v;
      });
    });
    return { labels: labels, rows: rows };
  }

  var SUBJECT_RE = /^معلم\s+(.+?)\s*[-–—]\s*(تقييم|تعليق)\s*$/;

  function commentParts(raw){
    var t = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!t) return [];
    var re = /(?:^|\s)([0-9\u0660-\u0669]{1,2})\s*[-\u2013.)]\s*/g;
    var marks = [], m;
    while ((m = re.exec(t)) !== null) marks.push({ start: m.index, textStart: re.lastIndex });
    if (marks.length && t.slice(0, marks[0].start).trim() === '') {
      var parts = [];
      for (var i = 0; i < marks.length; i++) {
        var end = (i + 1 < marks.length) ? marks[i + 1].start : t.length;
        var seg = t.slice(marks[i].textStart, end).trim();
        if (seg) parts.push(seg);
      }
      if (parts.length) return parts;
    }
    return [t];
  }

  function parseInfo(tbl){
    var info = {};
    tbl.rows.forEach(function(r){
      var k = String((r && r[0]) || '').trim();
      var v = String((r && r[1]) || '').trim();
      if (k && k !== 'البيان') info[k] = v;
    });
    return info;
  }

  function parseStudentSheet(tbl){
    var idx = { name:-1, id:-1, phone:-1, grade:-1, section:-1 };
    var subjects = [];
    tbl.labels.forEach(function(label, i){
      var l = String(label || '').trim();
      if (l === 'اسم الطالب') idx.name = i;
      else if (l === 'رقم الهوية') idx.id = i;
      else if (l === 'رقم الجوال') idx.phone = i;
      else if (l === 'الصف') idx.grade = i;
      else if (l === 'الفصل') idx.section = i;
      var m = l.match(SUBJECT_RE);
      if (m){
        var name = m[1].trim(), field = m[2];
        var s = null;
        for (var k=0;k<subjects.length;k++) if (subjects[k].name === name) s = subjects[k];
        if (!s){ s = { name:name, rate:-1, comment:-1 }; subjects.push(s); }
        if (field === 'تقييم') s.rate = i; else s.comment = i;
      }
    });
    if (idx.id < 0 || idx.phone < 0 || idx.name < 0) return null;
    return { idx: idx, subjects: subjects, rows: tbl.rows };
  }

  var cache = null;
  var loadingPromise = null;
  function loadAll(){
    if (loadingPromise) return loadingPromise;
    loadingPromise = (function(){
      return (async function(){
        var names = [];
        try {
          var classesTbl = tableOf(await gviz(CLASSES_SHEET));
          classesTbl.rows.forEach(function(r){
            var v = String((r && r[0]) || '').trim();
            if (v && v !== 'تبويبات بيانات الطلاب' && names.indexOf(v) === -1) names.push(v);
          });
        } catch(e){ /* the classes tab is optional */ }
        if (names.indexOf(DEFAULT_DATA_SHEET) === -1) names.unshift(DEFAULT_DATA_SHEET);

        var sheets = [];
        for (var i=0;i<names.length;i++){
          try {
            var parsed = parseStudentSheet(tableOf(await gviz(names[i])));
            if (parsed && parsed.rows.length){ parsed.title = names[i]; sheets.push(parsed); }
          } catch(e){ /* skip a sheet that will not load */ }
        }
        var info = {};
        try { info = parseInfo(tableOf(await gviz(SCHOOL_SHEET))); } catch(e){ info = {}; }
        cache = { sheets: sheets, info: info };
        return cache;
      })();
    })().catch(function(err){ loadingPromise = null; throw err; });
    return loadingPromise;
  }

  function trackLookup(found, studentId, sheetName){
    try {
      if (!window.VISITOR_ENDPOINT) return;
      var q = window.VISITOR_ENDPOINT +
              '?found=' + (found ? '1' : '0') +
              '&student=' + encodeURIComponent(studentId || '') +
              '&sheet=' + encodeURIComponent(sheetName || '');
      if (navigator.sendBeacon) { navigator.sendBeacon(q); return; }
      fetch(q, { mode: 'no-cors', cache: 'no-store' }).catch(function(){});
    } catch(e){}
  }

  function sameNumber(a, b){
    if (!a || !b) return false;
    if (a === b) return true;
    var x = a.replace(/^0+/, ''), y = b.replace(/^0+/, '');
    return x === y && x.length > 0;
  }
  function findStudent(data, idInput, phoneInput){
    for (var s=0;s<data.sheets.length;s++){
      var sheet = data.sheets[s];
      for (var r=0;r<sheet.rows.length;r++){
        var row = sheet.rows[r];
        if (!row) continue;
        var rowId = digitsOnly(row[sheet.idx.id]);
        var rowPhone = digitsOnly(row[sheet.idx.phone]);
        if (!rowId || !rowPhone) continue;
        if (sameNumber(rowId, idInput) && sameNumber(rowPhone, phoneInput)){
          return { sheet: sheet, row: row };
        }
      }
    }
    return null;
  }

  /* ---------- views ---------- */
  var app = document.getElementById('app');
  document.getElementById('navIcon').innerHTML = icon('cap', 22);

  function subjectIcon(name){
    if (name.indexOf('رياضيات') >= 0) return 'math';
    if (name.indexOf('علوم') >= 0) return 'flask';
    if (name.indexOf('رقمية') >= 0 || name.indexOf('حاسب') >= 0) return 'device';
    if (name.indexOf('فنية') >= 0) return 'palette';
    if (name.indexOf('بدنية') >= 0) return 'ball';
    return 'book';
  }

  function loginView(prefill){
    var cached = cache || {};
    var info = cached.info || {};
    var term = info['الفصل الدراسي'] || TERM_LABEL;
    var school = info['اسم المدرسة'] || SCHOOL_LABEL;
    app.innerHTML =
      '<div class="school-logo" style="margin:0 auto 10px;width:104px;height:96px"></div>' +
      '<p class="schoolname" id="schoolName">' + esc(school) + '</p>' +
      '<section class="hero"><div class="orb" aria-hidden="true"></div>' +
        '<span class="term">' + icon('calendar',14) + '<span id="termLabel">' + esc(term) + '</span></span>' +
        '<h1>متابعة تقدّم الطالب</h1>' +
        '<p class="muted">أدخل رقم هوية الطالب ورقم جوال ولي الأمر لعرض تقييم المواد وملاحظات المعلمين.</p>' +
      '</section>' +
      '<form id="lookup" novalidate>' +
        '<div class="field"><label for="sid">رقم الهوية</label>' +
          '<input id="sid" name="sid" type="text" inputmode="numeric" autocomplete="off" placeholder="مثال: 1" value="' + esc(prefill && prefill.id || '') + '"></div>' +
        '<div class="field"><label for="phone">رقم الجوال</label>' +
          '<input id="phone" name="phone" type="text" inputmode="numeric" autocomplete="off" placeholder="مثال: 1" value="' + esc(prefill && prefill.phone || '') + '"></div>' +
        '<button class="btn" id="go" type="submit">عرض النتيجة</button>' +
        '<button class="ghost" id="demo" type="button">تعبئة مثال تجريبي</button>' +
      '</form>' +
      '<div class="loading" id="loading"><span class="spin" aria-hidden="true"></span>جارٍ تحميل البيانات…</div>' +
      '<div class="alert" id="alert" role="alert"></div>' +
      '<div class="notice">' + icon('lock',14) +
        '<span>نسخة تجريبية: كل الأسماء والأرقام في هذه الصفحة وهمية، والبيانات للعرض فقط.</span></div>' +
      '<footer class="footer">' + icon('lock',12) + 'عرض خاص بولي الأمر</footer>';

    var form = document.getElementById('lookup');
    var alertBox = document.getElementById('alert');
    var loading = document.getElementById('loading');
    var go = document.getElementById('go');
    document.getElementById('demo').addEventListener('click', function(){
      document.getElementById('sid').value = '1';
      document.getElementById('phone').value = '1';
      document.getElementById('sid').focus();
    });
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      alertBox.className = 'alert';
      var idInput = digitsOnly(document.getElementById('sid').value);
      var phoneInput = digitsOnly(document.getElementById('phone').value);
      if (!idInput || !phoneInput){
        alertBox.className = 'alert error show';
        alertBox.textContent = 'أدخل رقم الهوية ورقم الجوال ثم اضغط عرض النتيجة.';
        return;
      }
      go.disabled = true;
      loading.classList.add('show');
      loadAll().then(function(data){
        var hit = findStudent(data, idInput, phoneInput);
        loading.classList.remove('show');
        go.disabled = false;
        if (hit) { trackLookup(true, idInput, hit.sheet.title); renderResult(data, hit); }
        else { trackLookup(false, idInput, ''); renderNotFound(); }
      }).catch(function(){
        loading.classList.remove('show');
        go.disabled = false;
        alertBox.className = 'alert error show';
        alertBox.textContent = 'تعذّر تحميل البيانات الآن. تحقّق من اتصال الإنترنت وحاول مرة أخرى.';
      });
    });
  }

  function renderResult(data, hit){
    var info = data.info || {};
    var term = info['الفصل الدراسي'] || TERM_LABEL;
    var updated = info['آخر تحديث'] || UPDATED_LABEL;
    var school = info['اسم المدرسة'] || SCHOOL_LABEL;
    var row = hit.row, idx = hit.sheet.idx;
    var name = String(row[idx.name] || '').trim();
    var grade = idx.grade >= 0 ? String(row[idx.grade] || '').trim() : '';
    var section = idx.section >= 0 ? String(row[idx.section] || '').trim() : '';
    var subline = [grade, section].filter(Boolean).join(' · ');

    var cards = '';
    var tone = 0;
    hit.sheet.subjects.forEach(function(s){
      if (s.rate < 0) return;
      var rawRate = toLatinDigits(String(row[s.rate] == null ? '' : row[s.rate])).trim();
      var rate = rawRate === '' ? null : Math.max(0, Math.min(10, parseInt(rawRate, 10)));
      if (rate === null || isNaN(rate)) return;
      var parts = s.comment >= 0 ? commentParts(row[s.comment]) : [];
      var commentsHtml = '';
      if (parts.length === 1) {
        commentsHtml = '<p>' + esc(parts[0]) + '</p>';
      } else if (parts.length > 1) {
        commentsHtml = '<ul class="points">';
        for (var pi = 0; pi < parts.length; pi++) {
          commentsHtml += '<li>' + esc(parts[pi]) + '</li>';
        }
        commentsHtml += '</ul>';
      }
      var thisTone = (tone++ % 2 === 0) ? 'mint' : 'lilac';

      cards += '<article class="subject">' +
        '<div class="subjecthead">' +
          '<span class="tile ' + thisTone + '">' + icon(subjectIcon(s.name), 20) + '</span>' +
          '<div><h3>' + esc(s.name) + '</h3></div>' +
        '</div>' +
        '<div class="rating">' + starsSVG(rate) +
          '<span class="score">' + arabicNum(rate) + ' من ' + arabicNum(10) + '</span>' +
        '</div>' +
        (commentsHtml ? '<div class="comment"><span class="eyebrow">ملاحظة المعلم</span>' + commentsHtml + '</div>' : '') +
      '</article>';
    });

    app.innerHTML =
      '<div class="school-logo" style="margin:0 auto 10px;width:104px;height:96px"></div>' +
      (school ? '<p class="schoolname">' + esc(school) + '</p>' : '') +
      '<section class="hero"><div class="orb" aria-hidden="true"></div>' +
        '<span class="term">' + icon('calendar',14) + esc(term) + '</span>' +
        '<h1>متابعة تقدّم الطالب</h1>' +
        '<p class="name">' + esc(name) + '</p>' +
        (subline ? '<p class="muted">' + esc(subline) + '</p>' : '') +
        '<div class="session">آخر تحديث: ' + esc(updated) + '</div>' +
      '</section>' +
      '<div class="heading"><h2>التقييم حسب المادة</h2><span>ملخّص وملاحظات المعلمين</span></div>' +
      '<div id="cards">' + cards + '</div>' +
      '<div class="actions">' +
        '<button class="btn secondary" id="back" type="button">بحث جديد</button>' +
      '</div>' +
      '<footer class="footer">' + icon('lock',12) + 'عرض خاص بولي الأمر</footer>' +
      '<div class="school-logo" role="img" aria-label="شعار مدارس آفاق الهداية"></div>';

    document.getElementById('back').addEventListener('click', function(){ window.scrollTo(0,0); loginView(); });
    window.scrollTo(0,0);
  }

  function renderNotFound(){
    app.innerHTML =
      '<div class="emptywrap">' +
        '<div class="icon">' + icon('search',26) + '</div>' +
        '<h2>لم نجد نتيجة مطابقة</h2>' +
        '<p>تأكّد من رقم الهوية ورقم الجوال معًا، ثم حاول مرة أخرى. وإذا استمرت المشكلة، تواصل مع إدارة المدرسة.</p>' +
      '</div>' +
      '<div class="actions"><button class="btn" id="back" type="button">محاولة أخرى</button></div>' +
      '<footer class="footer">' + icon('lock',12) + 'عرض خاص بولي الأمر</footer>';
    document.getElementById('back').addEventListener('click', function(){ window.scrollTo(0,0); loginView(); });
    window.scrollTo(0,0);
  }

  function loadSchoolInfo(){
    gviz(SCHOOL_SHEET).then(function(resp){
      var info = parseInfo(tableOf(resp));
      var sn = document.getElementById('schoolName');
      var tl = document.getElementById('termLabel');
      if (sn && info['اسم المدرسة']) sn.textContent = info['اسم المدرسة'];
      if (tl && info['الفصل الدراسي']) tl.textContent = info['الفصل الدراسي'];
    }).catch(function(){});
  }

  loginView();
  loadSchoolInfo();
})();
