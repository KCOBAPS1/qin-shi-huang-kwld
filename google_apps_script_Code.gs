/**
 * 秦始皇 AI × KWLD 教學數字人 — 11 欄 Google Apps Script (A–K)
 * 標題列：A:時間, B:班別學號, C:KWLD階段, D:模式, E:學生提問／分享內容, F:AI回答, G:主題, H:K精選, I:W精選, J:L精選, K:D精選
 * 注意：切勿在空白列預先插入核取方塊！本腳本會在 doPost 寫入新列時動態於 H:K 插入核取方塊。
 */

var HEADERS = [
  '時間',
  '班別學號',
  'KWLD階段',
  '模式',
  '學生提問／分享內容',
  'AI回答',
  '主題',
  'K精選',
  'W精選',
  'L精選',
  'D精選'
];

function getTargetSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  try {
    var sheet = getTargetSheet_();
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var now = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd HH:mm:ss');
    var studentName = String(data.studentName || '訪客').trim();
    var kwldStage = String(data.kwldStage || 'W').trim().toUpperCase();
    var mode = String(data.mode || 'AI對話').trim();
    var question = String(data.question || '').trim();
    var answer = String(data.answer || '').trim();
    var topic = String(data.topic || '').trim();

    sheet.appendRow([
      now,
      studentName,
      kwldStage,
      mode,
      question,
      answer,
      topic,
      false,
      false,
      false,
      false
    ]);

    // 僅對新寫入的這一列動態插入 H:K（第 8–11 欄）核取方塊
    var newRow = sheet.getLastRow();
    sheet.getRange(newRow, 8, 1, 4).insertCheckboxes();

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', row: newRow }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    var sheet = getTargetSheet_();
    var lastRow = sheet.getLastRow();
    var stats = { total: 0, K: 0, W: 0, L: 0, D: 0 };
    var kwld = { K: [], W: [], L: [], D: [] };

    if (lastRow > 1) {
      var values = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
      for (var i = 0; i < values.length; i++) {
        var row = values[i];
        var studentName = String(row[1] || '').trim();
        var stage = String(row[2] || '').trim().toUpperCase();
        var question = String(row[4] || '').trim();
        var answer = String(row[5] || '').trim();
        var topic = String(row[6] || '').trim();

        // 略過完全空白列
        if (!studentName && !question) continue;

        // 全列累計（不去重、不限人數）
        stats.total++;
        if (stage === 'K' || stage === 'W' || stage === 'L' || stage === 'D') {
          stats[stage]++;
        }

        var item = {
          time: String(row[0] || ''),
          studentName: studentName,
          kwldStage: stage,
          question: question,
          answer: answer,
          topic: topic
        };

        // 獨立擷取 H(K精選), I(W精選), J(L精選), K(D精選)
        if (row[7] === true) kwld.K.unshift(item);
        if (row[8] === true) kwld.W.unshift(item);
        if (row[9] === true) kwld.L.unshift(item);
        if (row[10] === true) kwld.D.unshift(item);
      }
    }

    var output = {
      status: 'ready',
      stats: stats,
      kwld: kwld,
      recommended: kwld.W.concat(kwld.K, kwld.L, kwld.D),
      discoveries: kwld.D
    };

    return ContentService
      .createTextOutput(JSON.stringify(output))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
