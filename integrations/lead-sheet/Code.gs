/** @OnlyCurrentDoc */
const LEADS_TAB = 'Ostendic Enquiries';
const METRICS_TAB = 'Ostendic Results';
const COL = {
  id: 0, received: 1, source: 2, campaign: 3, name: 4, email: 5, company: 6,
  interest: 7, budget: 8, message: 9, phone: 10, status: 11, count: 12,
  firstSent: 13, lastSent: 14, replied: 15, booked: 16, won: 17, optedOut: 18,
  due: 19, subject: 20, draft: 21
};
const HEADERS = [
  'Enquiry ID', 'Received at', 'Source', 'Campaign', 'Name', 'Email', 'Company',
  'Service interest', 'Budget', 'Enquiry', 'Phone', 'Status', 'Emails sent',
  'First email sent at', 'Last email sent at', 'Reply recorded at', 'Call booked at',
  'Deal won at', 'Opt-out recorded at', 'Next email due', 'Email subject', 'Email draft'
];
const DAY_MS = 86400000;
const ADMIN_STATUSES = { replied: 'In progress', 'in-progress': 'In progress', won: 'Won', lost: 'Lost' };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Ostendic')
    .addItem('Sync enquiries now', 'syncOstendicEnquiries')
    .addSeparator()
    .addItem('Record selected email as sent', 'recordOstendicSent')
    .addItem('Record selected lead as replied', 'recordOstendicReplied')
    .addItem('Record selected call as booked', 'recordOstendicBooked')
    .addItem('Record selected deal as won', 'recordOstendicWon')
    .addItem('Record selected deal as lost', 'recordOstendicLost')
    .addItem('Record selected lead as opted out', 'recordOstendicOptedOut')
    .addToUi();
}

function setupOstendicSheet() {
  const doc = leadDocument_();
  const sheet = ensureLeadTab_(doc);
  writeMetrics_(doc, leadRows_(sheet));
  onOpen();
}

function enableOstendicSync() {
  // Run once after a successful manual sync.
  syncOstendicEnquiries();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncOstendicEnquiries')) {
    ScriptApp.newTrigger('syncOstendicEnquiries').timeBased().everyMinutes(15).create();
  }
}

function syncOstendicEnquiries() {
  const properties = PropertiesService.getScriptProperties();
  const url = properties.getProperty('LEAD_FEED_URL');
  const token = properties.getProperty('LEAD_FEED_TOKEN');
  if (!url || !/^https:\/\//i.test(url) || !token || token.length < 32) {
    throw new Error('Set the HTTPS feed URL and matching private token in Script Properties.');
  }
  const response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + token }, followRedirects: false, muteHttpExceptions: true
  });
  if (response.getResponseCode() !== 200) {
    throw new Error('Lead feed returned HTTP ' + response.getResponseCode());
  }
  const feed = JSON.parse(response.getContentText());
  if (!Array.isArray(feed.items)) throw new Error('Lead feed response is missing its enquiries.');
  return withSheetLock_(() => {
    const doc = leadDocument_();
    const sheet = ensureLeadTab_(doc);
    const rows = leadRows_(sheet);
    mergeFeed_(rows, feed.items, new Date());
    refreshDrafts_(rows, new Date());
    saveRows_(sheet, rows);
    writeMetrics_(doc, rows, feed.windowFull ? 'Feed reached its 1,000-enquiry window. Review sync coverage.' : '');
  });
}

function recordOstendicSent() { updateSelected_('Sent'); }
function recordOstendicReplied() { updateSelected_('Replied'); }
function recordOstendicBooked() { updateSelected_('Booked'); }
function recordOstendicWon() { updateSelected_('Won'); }
function recordOstendicLost() { updateSelected_('Lost'); }
function recordOstendicOptedOut() { updateSelected_('Opted out'); }

function updateSelected_(action) {
  const selection = SpreadsheetApp.getActiveRange();
  if (!selection || selection.getSheet().getName() !== LEADS_TAB || selection.getRow() < 2 ||
      selection.getNumRows() !== 1) throw new Error('Select one enquiry row first.');
  const selectedId = String(selection.getSheet().getRange(selection.getRow(), 1).getValue());
  withSheetLock_(() => {
    const doc = leadDocument_();
    const sheet = ensureLeadTab_(doc);
    const rows = leadRows_(sheet);
    const row = rows.find(item => String(item[COL.id]) === selectedId);
    if (!row) throw new Error('The selected enquiry is no longer in the sheet.');
    const now = new Date();
    if (action === 'Sent') {
      refreshDrafts_(rows, now);
      if (!row[COL.draft]) throw new Error('This enquiry has no email due to record as sent.');
      row[COL.count] = Number(row[COL.count] || 0) + 1;
      row[COL.firstSent] = row[COL.firstSent] || now;
      row[COL.lastSent] = now;
    } else {
      recordStatus_(row, action, now);
    }
    refreshDrafts_(rows, now);
    saveRows_(sheet, rows);
    writeMetrics_(doc, rows);
  });
}

function mergeFeed_(rows, items, now) {
  const byId = new Map(rows.map(row => [String(row[COL.id]), row]));
  for (const item of items) {
    if (!item.id) continue;
    const existing = byId.get(String(item.id));
    if (item.status === 'spam') {
      if (existing && !existing[COL.optedOut]) recordStatus_(existing, 'Spam', now);
      continue;
    }
    if (!item.email || !Number.isFinite(Date.parse(item.at))) continue;
    if (existing) {
      const found = ADMIN_STATUSES[item.status];
      if (found && existing[COL.status] === 'New') {
        // For older admin records the observation time is the first verified date available.
        recordStatus_(existing, found, now);
      }
      continue;
    }
    const row = [
      textCell_(item.id), new Date(item.at), textCell_(item.source || 'direct / unknown'),
      textCell_(item.campaign), textCell_(item.name), textCell_(String(item.email).toLowerCase()),
      textCell_(item.company), textCell_(item.interest), textCell_(item.budget), textCell_(item.message),
      textCell_(item.phone), 'New', 0, '', '', '', '', '', '', '', '', ''
    ];
    const found = ADMIN_STATUSES[item.status];
    if (found) recordStatus_(row, found, now);
    rows.push(row);
    byId.set(String(item.id), row);
  }
}

function recordStatus_(row, status, now) {
  if (row[COL.optedOut] && status !== 'Opted out') throw new Error('This contact opted out.');
  row[COL.status] = status;
  const stamps = { Replied: COL.replied, Booked: COL.booked, Won: COL.won, 'Opted out': COL.optedOut };
  if (Object.prototype.hasOwnProperty.call(stamps, status) && !row[stamps[status]]) row[stamps[status]] = now;
}

function refreshDrafts_(rows, now) {
  const optedOut = new Set(rows.filter(row => row[COL.optedOut]).map(row => row[COL.email]));
  for (const row of rows) {
    const count = Number(row[COL.count] || 0);
    row[COL.due] = row[COL.subject] = row[COL.draft] = '';
    if (row[COL.status] !== 'New' || optedOut.has(row[COL.email]) || !Number.isInteger(count) || count < 0 || count >= 3 ||
        row[COL.replied] || row[COL.booked] || row[COL.won]) continue;

    const base = new Date(count ? row[COL.lastSent] : row[COL.received]).getTime();
    if (!Number.isFinite(base)) continue;
    const due = new Date(base + [0, 2, 3][count] * DAY_MS);
    row[COL.due] = due;
    if (due > now) continue;

    const firstName = String(row[COL.name]).replace(/^'/, '').trim().split(/\s+/)[0] || 'there';
    const messages = [
      'Thanks for getting in touch with Ostendic. I’ve received your enquiry and will review it. If there’s one part of your current process you’d like to fix first, reply with a brief example.',
      'Following up on your enquiry. Where does the work slow down today, and what tools do you already use? A short example will help me suggest a practical first step.',
      'One last note on your Ostendic enquiry. If it’s still a priority, reply with a good time to discuss it. If you’d prefer no further follow-up, just let me know.'
    ];
    row[COL.subject] = 'Your Ostendic enquiry [' + String(row[COL.id]).slice(0, 12) + ']';
    row[COL.draft] = 'Hi ' + firstName + ',\n\n' + messages[count] + '\n\nHarsh\nOstendic';
  }
}

// Treat visitor fields as plain text when writing them to Google Sheets.
function textCell_(value) {
  const text = String(value ?? '');
  return /^\s*[=+\-@]/.test(text) ? "'" + text : text;
}

function leadDocument_() {
  const doc = SpreadsheetApp.getActiveSpreadsheet();
  if (!doc) throw new Error('Open this script from Extensions in the private enquiry Sheet.');
  return doc;
}

function ensureLeadTab_(doc) {
  const sheet = doc.getSheetByName(LEADS_TAB) || doc.insertSheet(LEADS_TAB);
  if (!sheet.getLastRow()) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  if (sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0].some((value, index) => value !== HEADERS[index])) {
    throw new Error('Restore the original enquiry column headings before syncing.');
  }
  return sheet;
}

function leadRows_(sheet) {
  const length = sheet.getLastRow() - 1;
  return length > 0 ? sheet.getRange(2, 1, length, HEADERS.length).getValues().filter(row => row[COL.id]) : [];
}

function saveRows_(sheet, rows) {
  if (!rows.length) return;
  const current = sheet.getMaxRows();
  if (rows.length + 1 > current) sheet.insertRowsAfter(current, rows.length + 1 - current);
  // Protect free text again after getValues(), which can remove a prior literal prefix.
  const textColumns = [
    COL.id, COL.source, COL.campaign, COL.name, COL.email, COL.company,
    COL.interest, COL.budget, COL.message, COL.phone
  ];
  const safe = rows.map(row => {
    const values = row.slice();
    textColumns.forEach(column => { values[column] = textCell_(values[column]); });
    return values;
  });
  sheet.getRange(2, 1, safe.length, HEADERS.length).setValues(safe);
  const stale = sheet.getLastRow() - 1 - safe.length;
  if (stale > 0) sheet.getRange(safe.length + 2, 1, stale, HEADERS.length).clearContent();
}

function metricsTab_(doc) {
  return doc.getSheetByName(METRICS_TAB) || doc.insertSheet(METRICS_TAB);
}

function writeMetrics_(doc, rows, warning) {
  rows = rows.filter(row => row[COL.source] !== 'ostendic-test');
  const sheet = metricsTab_(doc);
  const times = rows.filter(r => r[COL.firstSent]).map(r => (
    (new Date(r[COL.firstSent]).getTime() - new Date(r[COL.received]).getTime()) / 60000
  )).filter(t => Number.isFinite(t) && t >= 0).sort((a, b) => a - b);
  const midpoint = Math.floor(times.length / 2);
  const median = !times.length ? '' : Math.round(times.length % 2
    ? times[midpoint] : (times[midpoint - 1] + times[midpoint]) / 2);
  const sources = new Map();
  for (const row of rows) sources.set(row[COL.source], (sources.get(row[COL.source]) || 0) + 1);
  const metrics = [
    ['Pilot measure', 'Value'], ['Captured enquiries', rows.length],
    ['First emails recorded as sent', rows.filter(r => r[COL.firstSent]).length],
    ['Replies recorded', rows.filter(r => r[COL.replied]).length],
    ['Calls booked', rows.filter(r => r[COL.booked]).length],
    ['Deals won', rows.filter(r => r[COL.won]).length],
    ['Median minutes to first recorded email', median],
    ['Status', warning || ''], ['', ''], ['Enquiries by source', 'Count'],
    ...Array.from(sources, ([key, count]) => [textCell_(key), count])
  ];
  sheet.clearContents();
  sheet.getRange(1, 1, metrics.length, metrics[0].length).setValues(metrics);
}

function withSheetLock_(action) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const result = action();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}
