/**
 * מחקר חוש הריח: קבלת תשובות מהשאלון ושמירתן ב-Google Sheet.
 * מדביקים את הקובץ ב-Extensions > Apps Script של הגיליון, ומפרסמים כ-Web App (ראו README).
 *
 * גיליונות שנוצרים אוטומטית:
 *   participants  שורה לכל משתתף: פרטים כלליים, סדר הדגימות ותשובות ההתאמה
 *   samples       שורה לכל משתתף × דגימה (פורמט ארוך, מוכן ל-JASP / R)
 * גיליון אופציונלי שהחוקרים יוצרים בעצמם:
 *   key           עמודה A: קוד הדגימה, עמודה B: האות של התיאור הנכון (א–ז). שורה ראשונה = כותרות.
 *                 אם הגיליון קיים, נספר אוטומטית מספר ההתאמות הנכונות. הגיליון לא נחשף לשאלון.
 */

var LETTERS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז'];

var P_HEADERS = ['submission_id', 'received_at', 'participant', 'test', 'started_at', 'submitted_at',
  'gender', 'age', 'smoker', 'cold', 'perfume_freq', 'order']
  .concat(LETTERS.map(function (l) { return 'match_' + l; }))
  .concat(['match_correct', 'user_agent']);

var S_HEADERS = ['submission_id', 'participant', 'test', 'position', 'code', 'rating_1_5', 'feeling_5_1',
  'day', 'night', 'winter', 'spring', 'summer', 'fall', 'answered_at'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var ps = sheet_(ss, 'participants', P_HEADERS);
    var smp = sheet_(ss, 'samples', S_HEADERS);

    // אותה הגשה לא תירשם פעמיים (למשל אחרי ניסיון שליחה חוזר)
    var last = ps.getLastRow();
    if (last > 1) {
      var ids = ps.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return r[0]; });
      if (ids.indexOf(d.submissionId) !== -1) return json_({ ok: true, duplicate: true });
    }

    var m = d.matching || {};
    var dm = d.demographics || {};
    ps.appendRow([d.submissionId, new Date(), d.participant, d.test ? 1 : 0, d.startedAt, d.submittedAt,
      dm.gender, dm.age, dm.smoker, dm.cold, dm.freq, (d.order || []).join(' ')]
      .concat(LETTERS.map(function (l) { return m[l] || ''; }))
      .concat([correct_(ss, m), d.userAgent]));

    var rows = (d.samples || []).map(function (s) {
      return [d.submissionId, d.participant, d.test ? 1 : 0, s.pos, s.code, Number(s.rating), Number(s.feeling),
        s.day, s.night, s.winter, s.spring, s.summer, s.fall, s.at];
    });
    if (rows.length) smp.getRange(smp.getLastRow() + 1, 1, rows.length, S_HEADERS.length).setValues(rows);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: 'olfaction-study' });
}

function correct_(ss, matching) {
  var key = ss.getSheetByName('key');
  if (!key || key.getLastRow() < 2) return '';
  var map = {};
  key.getRange(2, 1, key.getLastRow() - 1, 2).getValues().forEach(function (r) { map[String(r[0]).trim()] = String(r[1]).trim(); });
  var n = 0;
  LETTERS.forEach(function (l) { var code = String(matching[l] || ''); if (code && map[code] === l) n++; });
  return n;
}

function sheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
