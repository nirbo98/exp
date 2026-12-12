(function () {
  "use strict";
  var C = window.STUDY_CONFIG;
  var KEY = "olf_state_v1";
  var OUTBOX = "olf_outbox_v1";
  var TEST = /[?&]test=1/.test(location.search);
  var SPEED = TEST ? 20 : 1;
  var N = C.codes.length;
  var app = document.getElementById("app");

  var FEELINGS = [
    { v: 5, t: "אוהב/ת מאוד" }, { v: 4, t: "אוהב/ת" }, { v: 3, t: "בסדר" },
    { v: 2, t: "לא אוהב/ת" }, { v: 1, t: "שונא/ת" }
  ];
  var SEASONS = [["winter", "חורף"], ["spring", "אביב"], ["summer", "קיץ"], ["fall", "סתיו"]];

  // ---------- state ----------
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function fresh() {
    return { id: uid(), step: "welcome", sampleIdx: 0, samples: [], matching: {}, demo: {}, test: TEST, startedAt: new Date().toISOString() };
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
  var S = (/[?&]reset=1/.test(location.search) ? null : load()) || fresh();

  // Williams design for an odd number of samples: 2N sequences, balanced for first-order carryover.
  function williamsOrder(participant) {
    var base = [0], lo = 1, hi = N - 1;
    while (base.length < N) { base.push(lo++); if (base.length < N) base.push(hi--); }
    var k = (participant - 1) % (2 * N);
    var row = base.map(function (b) { return (b + (k % N)) % N; });
    if (k >= N) row.reverse();
    return row.map(function (i) { return C.codes[i]; });
  }

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function radios(name, items, cls) {
    return '<div class="opts ' + (cls || "") + '">' + items.map(function (it) {
      return '<label class="opt"><input type="radio" name="' + name + '" value="' + esc(it.v) + '"><span>' + esc(it.t) + "</span></label>";
    }).join("") + "</div>";
  }
  function checks(items, cls) {
    return '<div class="opts ' + (cls || "") + '">' + items.map(function (it) {
      return '<label class="opt"><input type="checkbox" name="' + it[0] + '"><span>' + esc(it[1]) + "</span></label>";
    }).join("") + "</div>";
  }
  function val(name) { var el = app.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }
  function checked(name) { var el = app.querySelector('input[name="' + name + '"]'); return el && el.checked ? 1 : 0; }
  function setErr(msg) { var e = app.querySelector(".err"); if (e) e.textContent = msg || ""; }
  function progress(label, frac) {
    document.getElementById("step").textContent = label || "";
    document.getElementById("progress").style.width = Math.round((frac || 0) * 100) + "%";
  }
  function go(step) { S.step = step; save(); render(); window.scrollTo(0, 0); }
  function on(sel, ev, fn) { var el = app.querySelector(sel); if (el) el.addEventListener(ev, fn); }

  // ---------- screens ----------
  var screens = {};

  screens.welcome = function () {
    progress("", 0);
    var resume = S.participant ? '<button class="btn ghost" id="restart">התחלה מחדש (משתתף/ת חדש/ה)</button>' : "";
    app.innerHTML =
      '<div class="card"><h1>שלום, ותודה על ההשתתפות</h1>' +
      "<p>תריחו כמה בשמים על רצועות הרחה. כל רצועה מסומנת בקוד בן שלוש ספרות, ושמות הבשמים לא ייחשפו. אין תשובות נכונות או שגויות: אנחנו מתעניינים בתחושה שלכם.</p>" +
      "<p>אפשר להפסיק בכל שלב. השאלון אנונימי ומזוהה במספר משתתף בלבד.</p>" +
      '<p class="muted">לא משתתפים במחקר אם יש אלרגיה לבשמים, אסתמה או הצטננות היום.</p>' +
      '<label class="check"><input type="checkbox" id="consent"><span>קראתי, אני בן/בת 18 ומעלה, ואני מסכים/ה להשתתף.</span></label>' +
      '<button class="btn" id="next" disabled>התחלה</button>' + resume + "</div>";
    on("#consent", "change", function (e) { app.querySelector("#next").disabled = !e.target.checked; });
    on("#next", "click", function () { S.consent = true; go("partA"); });
    on("#restart", "click", function () { S = fresh(); save(); render(); });
  };

  screens.partA = function () {
    progress("חלק א'", 0.05);
    app.innerHTML =
      '<div class="card"><h2>חלק א\': פרטים כלליים</h2>' +
      '<div class="q"><label class="label" for="pid">מספר משתתף (קיבלתם מהחוקר/ת)</label><input type="number" id="pid" inputmode="numeric" min="1" max="999"></div>' +
      '<div class="q"><span class="label">מגדר</span>' + radios("gender", [{ v: "female", t: "אישה" }, { v: "male", t: "גבר" }, { v: "other", t: "אחר / מעדיף/ה לא לציין" }]) + "</div>" +
      '<div class="q"><label class="label" for="age">גיל</label><input type="number" id="age" inputmode="numeric" min="18" max="99"></div>' +
      '<div class="q"><span class="label">האם את/ה מעשן/ת?</span>' + radios("smoker", [{ v: 1, t: "כן" }, { v: 0, t: "לא" }], "two") + "</div>" +
      '<div class="q"><span class="label">האם יש לך היום הצטננות או אף סתום?</span>' + radios("cold", [{ v: 1, t: "כן" }, { v: 0, t: "לא" }], "two") + '<div id="coldnote"></div></div>' +
      '<div class="q"><span class="label">באיזו תדירות את/ה משתמש/ת בבושם?</span>' + radios("freq", [{ v: 4, t: "כל יום" }, { v: 3, t: "כמה פעמים בשבוע" }, { v: 2, t: "לעיתים רחוקות" }, { v: 1, t: "אף פעם" }], "four") + "</div>" +
      '<div class="err"></div><button class="btn" id="next">המשך</button></div>';
    app.querySelectorAll('input[name="cold"]').forEach(function (r) {
      r.addEventListener("change", function () {
        document.getElementById("coldnote").innerHTML = val("cold") === "1" ? '<div class="note">אם האף סתום, פנו לחוקר/ת לפני שממשיכים.</div>' : "";
      });
    });
    on("#next", "click", function () {
      var pid = parseInt(app.querySelector("#pid").value, 10);
      var age = parseInt(app.querySelector("#age").value, 10);
      var d = { gender: val("gender"), age: age, smoker: val("smoker"), cold: val("cold"), freq: val("freq") };
      if (!(pid >= 1 && pid <= 999)) return setErr("נא למלא מספר משתתף.");
      if (!d.gender || !d.smoker || !d.cold || !d.freq || isNaN(age)) return setErr("נא לענות על כל השאלות.");
      if (age < 18) return setErr("המחקר מיועד לבני/ות 18 ומעלה.");
      S.participant = pid; S.demo = d; S.order = williamsOrder(pid); S.sampleIdx = 0; S.samples = [];
      go("sample");
    });
  };

  screens.sample = function () {
    var i = S.sampleIdx, code = S.order[i];
    progress("דגימה " + (i + 1) + " מתוך " + N, 0.1 + 0.75 * (i / N));
    app.innerHTML =
      '<div class="card"><p class="muted">דגימה ' + (i + 1) + " מתוך " + N + "</p>" +
      "<p>קחו את הרצועה עם הקוד:</p><div class=\"big-code\">" + esc(code) + "</div>" +
      '<div class="q"><label class="label" for="code">הקלידו את הקוד שכתוב על הרצועה שבידכם</label><input type="text" id="code" class="code-input" inputmode="numeric" maxlength="3" autocomplete="off"></div>' +
      '<p class="muted">הריחו את הרצועה כמה שניות וענו על השאלות.</p>' +
      '<div class="q"><span class="label">1. כמה הבושם טוב בעיניך?</span>' + radios("rating", [1, 2, 3, 4, 5].map(function (n) { return { v: n, t: n }; }), "row") +
      '<div class="scale-ends"><span>1 גרוע מאוד</span><span>5 מצוין</span></div></div>' +
      '<div class="q"><span class="label">2. מה התחושה שלך כלפי הבושם?</span>' + radios("feeling", FEELINGS.map(function (f) { return { v: f.v, t: f.t }; })) + "</div>" +
      '<div class="q"><span class="label">3. מתי היית לובש/ת את הבושם הזה? <span class="muted">(אפשר לסמן את שתיהן)</span></span>' + checks([["day", "ביום"], ["night", "בלילה"]], "two") + "</div>" +
      '<div class="q"><span class="label">4. באיזו עונה הבושם מתאים? <span class="muted">(אפשר לסמן כמה)</span></span>' + checks(SEASONS, "four") + "</div>" +
      '<div class="err"></div><button class="btn" id="next">שמירה והמשך</button></div>';
    on("#code", "input", function () { setErr(""); });
    on("#next", "click", function () {
      var typed = app.querySelector("#code").value.trim();
      if (typed !== code) return setErr("הקוד שהוקלד לא תואם את הרצועה " + code + ". בדקו שאתם מחזיקים את הרצועה הנכונה.");
      var rec = { pos: i + 1, code: code, rating: val("rating"), feeling: val("feeling"), day: checked("day"), night: checked("night"),
        winter: checked("winter"), spring: checked("spring"), summer: checked("summer"), fall: checked("fall"), at: new Date().toISOString() };
      if (!rec.rating || !rec.feeling) return setErr("נא לענות על שאלות 1 ו-2.");
      if (!rec.day && !rec.night) return setErr("נא לסמן יום, לילה או שניהם.");
      if (!(rec.winter || rec.spring || rec.summer || rec.fall)) return setErr("נא לסמן לפחות עונה אחת.");
      S.samples[i] = rec;
      S.sampleIdx = i + 1;
      if (S.sampleIdx >= N) return go("matchIntro");
      var long = S.sampleIdx === C.breakAfterSample;
      S.pauseKind = long ? "long" : "short";
      S.pauseEnds = Date.now() + 1000 * Math.max(2, Math.round((long ? C.longBreak : C.pauseBetweenSamples) / SPEED));
      go("pause");
    });
  };

  var tick = null;
  screens.pause = function () {
    var long = S.pauseKind === "long";
    progress("הפסקה", 0.1 + 0.75 * (S.sampleIdx / N));
    app.innerHTML = '<div class="card"><h2>' + (long ? "הפסקה של 5 דקות" : "הפסקה קצרה") + "</h2>" +
      (long ? "<p>צאו מהחדר לאוויר נקי, כדי שחוש הריח ינוח. השאירו את הטלפון פתוח על המסך הזה.</p>"
            : "<p>הניחו את הרצועה בצד. בינתיים הריחו את עור היד או אוויר נקי.</p>") +
      '<div class="timer" id="t"></div><button class="btn" id="next" disabled>לדגימה הבאה</button></div>';
    var t = document.getElementById("t"), b = document.getElementById("next");
    function upd() {
      var left = Math.max(0, Math.ceil((S.pauseEnds - Date.now()) / 1000));
      t.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
      if (left === 0) { b.disabled = false; clearInterval(tick); }
    }
    clearInterval(tick); tick = setInterval(upd, 250); upd();
    b.addEventListener("click", function () { clearInterval(tick); go("sample"); });
  };

  screens.matchIntro = function () {
    progress("חלק ג'", 0.88);
    app.innerHTML = '<div class="card"><h2>חלק ג\': התאמת תיאור לבושם</h2>' +
      "<p>הריחו שוב את כל הרצועות. לכל תיאור, בחרו את קוד הרצועה שהכי מתאימה לו לדעתכם.</p><p>כל קוד מתאים לתיאור אחד בלבד.</p>" +
      '<button class="btn" id="next">המשך</button></div>';
    on("#next", "click", function () { go("match"); });
  };

  screens.match = function () {
    progress("חלק ג'", 0.92);
    var codes = C.codes.slice().sort();
    app.innerHTML = '<div class="card"><h2>איזו רצועה מתאימה לכל תיאור?</h2>' +
      C.descriptions.map(function (d) {
        return '<div class="match"><div class="d"><b>' + esc(d.id) + ".</b>" + esc(d.text) + '</div><select data-id="' + esc(d.id) + '"><option value="">בחרו קוד…</option>' +
          codes.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + "</option>"; }).join("") + "</select></div>";
      }).join("") + '<div class="err"></div><button class="btn" id="next">שליחה</button></div>';
    var sels = [].slice.call(app.querySelectorAll("select"));
    sels.forEach(function (s) { if (S.matching[s.dataset.id]) s.value = S.matching[s.dataset.id]; });
    function sync() {
      var used = {};
      sels.forEach(function (s) { if (s.value) used[s.value] = s; S.matching[s.dataset.id] = s.value || ""; });
      sels.forEach(function (s) { [].forEach.call(s.options, function (o) { o.disabled = !!(o.value && used[o.value] && used[o.value] !== s); }); });
      save();
    }
    sels.forEach(function (s) { s.addEventListener("change", sync); }); sync();
    on("#next", "click", function () {
      if (sels.some(function (s) { return !s.value; })) return setErr("נא לבחור קוד לכל תיאור.");
      go("submit");
    });
  };

  function payload() {
    return { submissionId: S.id, participant: S.participant, test: !!S.test, startedAt: S.startedAt, submittedAt: new Date().toISOString(),
      demographics: S.demo, order: S.order, samples: S.samples, matching: S.matching, userAgent: navigator.userAgent };
  }
  function outbox() { try { return JSON.parse(localStorage.getItem(OUTBOX)) || []; } catch (e) { return []; } }
  function send(p) {
    if (!C.scriptUrl) return Promise.reject(new Error("no-url"));
    return fetch(C.scriptUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "bad-response"); return j; });
  }

  screens.submit = function () {
    progress("שולח…", 0.97);
    if (!S.final) { S.final = payload(); save(); }
    var ob = outbox(); if (!ob.some(function (x) { return x.submissionId === S.final.submissionId; })) { ob.push(S.final); localStorage.setItem(OUTBOX, JSON.stringify(ob)); }
    app.innerHTML = '<div class="card"><h2>שולח את התשובות…</h2><p class="muted">אל תסגרו את הדף.</p><div class="err"></div><div id="retry"></div></div>';
    send(S.final).then(function () {
      var rest = outbox().filter(function (x) { return x.submissionId !== S.final.submissionId; });
      localStorage.setItem(OUTBOX, JSON.stringify(rest));
      S = fresh(); S.step = "done"; save(); render();
    }).catch(function (e) {
      if (e && e.message === "no-url") { S.step = "done"; S.savedLocalOnly = true; save(); render(); return; }
      setErr("השליחה נכשלה. התשובות שמורות במכשיר. בדקו חיבור לאינטרנט ונסו שוב.");
      document.getElementById("retry").innerHTML = '<button class="btn" id="again">ניסיון נוסף</button>';
      on("#again", "click", function () { render(); });
    });
  };

  screens.done = function () {
    progress("", 1);
    app.innerHTML = '<div class="card"><h1>תודה רבה על ההשתתפות!</h1>' +
      (S.savedLocalOnly ? '<div class="note">לא הוגדרה כתובת שליחה, ולכן התשובות נשמרו רק במכשיר הזה.</div>' : "<p>התשובות נשלחו. אפשר לסגור את הדף.</p>") +
      "</div>";
  };

  function render() {
    if (!C || !C.codes || C.codes.length !== C.descriptions.length) {
      app.innerHTML = '<div class="card">שגיאה בהגדרות: מספר הקודים לא שווה למספר התיאורים.</div>'; return;
    }
    (screens[S.step] || screens.welcome)();
  }
  render();

  // Quietly resend anything left in the outbox from an earlier failed submission.
  if (S.step !== "submit") {
    outbox().forEach(function (p) {
      send(p).then(function () {
        localStorage.setItem(OUTBOX, JSON.stringify(outbox().filter(function (x) { return x.submissionId !== p.submissionId; })));
      }).catch(function () {});
    });
  }
})();
