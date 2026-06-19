 SPREADSHEET_ID = '1OsR9leD_mkQiYXiZRPK4lUvEQza9sD0wOdPR9xP2GAo';
const SHEET_NAME = 'element_log';

const chemicalElements = {
  '氫': { english: 'Hydrogen', atomic: 1 },
  '氦': { english: 'Helium', atomic: 2 },
  '鋰': { english: 'Lithium', atomic: 3 },
  '鈹': { english: 'Beryllium', atomic: 4 },
  '硼': { english: 'Boron', atomic: 5 },
  '碳': { english: 'Carbon', atomic: 6 },
  '氮': { english: 'Nitrogen', atomic: 7 },
  '氧': { english: 'Oxygen', atomic: 8 },
  '氟': { english: 'Fluorine', atomic: 9 },
  '氖': { english: 'Neon', atomic: 10 },
  '鈉': { english: 'Sodium', atomic: 11 },
  '鎂': { english: 'Magnesium', atomic: 12 },
  '鋁': { english: 'Aluconstminium', atomic: 13 },
  '矽': { english: 'Silicon', atomic: 14 },
  '磷': { english: 'Phosphorus', atomic: 15 },
  '硫': { english: 'Sulfur', atomic: 16 },
  '氯': { english: 'Chlorine', atomic: 17 },
  '氬': { english: 'Argon', atomic: 18 },
  '鉀': { english: 'Potassium', atomic: 19 },
  '鈣': { english: 'Calcium', atomic: 20 },
  '鐵': { english: 'Iron', atomic: 26 },
  '銅': { english: 'Copper', atomic: 29 },
  '鋅': { english: 'Zinc', atomic: 30 },
  '銀': { english: 'Silver', atomic: 47 },
  '金': { english: 'Gold', atomic: 79 }
};

function doGet(e) {
  try {
    return handleRequest(getEventParams(e));
  } catch (error) {
    return createErrorJsonResponse(error);
  }
}

function doPost(e) {
  try {
    const payload = parsePostPayload(e);
    const params = getEventParams(e);

    Object.keys(payload || {}).forEach(function (key) {
      params[key] = payload[key];
    });

    return handleRequest(params);
  } catch (error) {
    return createErrorJsonResponse(error);
  }
}

function getEventParams(e) {
  const params = {};
  const event = e || {};

  const parameter = event.parameter || {};
  const parameters = event.parameters || {};

  Object.keys(parameter).forEach(function (key) {
    params[key] = normalizeParamValue(parameter[key]);
  });

  Object.keys(parameters).forEach(function (key) {
    params[key] = normalizeParamValue(parameters[key]);
  });

  return params;
}

function normalizeParamValue(value) {
  if (Array.isArray(value)) {
    return value.length > 0 ? value[0] : '';
  }
  if (value === undefined || value === null) {
    return '';
  }
  return String(value);
}

function handleRequest(params) {
  const safeParams = params || {};
  const action = normalizeAction(safeParams.action);
  const inferredAction = inferAction(safeParams);
  const resolvedAction = action || inferredAction;

  if (String(safeParams.__debug || '').trim() === '1') {
    return createJsonResponse({
      success: false,
      error: 'debug',
      action,
      inferredAction,
      resolvedAction,
      receivedKeys: Object.keys(safeParams),
      params: safeParams
    });
  }

  if (resolvedAction === 'lookup') {
    const name = getParameterValue(params, ['elementName', 'name']);
    const result = lookupElement(name);
    if (result) {
      return createJsonResponse({ success: true, english: result.english, atomic: result.atomic });
    }
    return createJsonResponse({ success: false, error: '找不到此元素。' });
  }

  if (resolvedAction === 'history') {
    return createJsonResponse({ success: true, data: loadHistory() });
  }

  if (resolvedAction === 'save') {
    const name = getParameterValue(params, ['elementName', 'name']);
    const english = getParameterValue(params, ['elementEnglish', 'english']);
    const atomic = getParameterValue(params, ['atomicNumber', 'atomic']);

    if (!name || !english || !atomic) {
      return createJsonResponse({ success: false, error: '缺少儲存所需欄位。' });
    }

    const sheet = getSheet();
    sheet.appendRow([
      new Date(),
      name,
      english,
      atomic
    ]);

    return createJsonResponse({ success: true });
  }

  return createJsonResponse({ success: false, error: '不支援的 action。' });
}

function normalizeAction(action) {
  return String(action || '').trim().toLowerCase();
}

function inferAction(params) {
  const hasName = getParameterValue(params, ['elementName', 'name']);
  const hasEnglish = getParameterValue(params, ['elementEnglish', 'english']);
  const hasAtomic = getParameterValue(params, ['atomicNumber', 'atomic']);

  if (hasName && hasEnglish && hasAtomic) {
    return 'save';
  }

  if (hasName && !hasEnglish && !hasAtomic) {
    return 'lookup';
  }

  if (params && Object.keys(params).length === 0) {
    return 'history';
  }

  return '';
}

function getParameterValue(params, keys) {
  for (let i = 0; i < keys.length; i += 1) {
    const value = params[keys[i]];
    if (value !== undefined && value !== null && value !== '') {
      return String(value).trim();
    }
  }
  return '';
}

function doOptions() {
  return createCorsResponse();
}

function createErrorJsonResponse(error) {
  const message = error && error.message ? error.message : String(error);
  return createJsonResponse({
    success: false,
    error: message
  });
}

function parsePostPayload(e) {
  if (!e || !e.postData || !e.postData.contents) {
    return {};
  }

  const contentType = (e.contentType || '').toLowerCase();
  const rawData = e.postData.contents;

  if (contentType.indexOf('application/json') !== -1 || looksLikeJson(rawData)) {
    try {
      return JSON.parse(rawData);
    } catch (error) {
      // fall through to form parsing below
    }
  }

  if (contentType.indexOf('application/x-www-form-urlencoded') !== -1 || rawData.indexOf('=') !== -1 || rawData.indexOf('&') !== -1) {
    const parsed = parseFormEncodedBody(rawData);
    if (Object.keys(parsed).length > 0) {
      return parsed;
    }
  }

  if (contentType.indexOf('text/plain') !== -1 || contentType.indexOf('text') !== -1) {
    return parseTextPayload(rawData);
  }

  return {};
}

function looksLikeJson(rawData) {
  const trimmed = (rawData || '').trim();
  return trimmed.startsWith('{') || trimmed.startsWith('[');
}

function parseTextPayload(rawData) {
  const data = {};
  if (!rawData || typeof rawData !== 'string') {
    return data;
  }

  rawData.split('&').forEach(part => {
    if (!part) {
      return;
    }
    const index = part.indexOf('=');
    if (index === -1) {
      data[part] = '';
    } else {
      const key = decodeURIComponent(part.slice(0, index));
      const value = decodeURIComponent(part.slice(index + 1));
      data[key] = value;
    }
  });

  return data;
}

function parseFormEncodedBody(body) {
  const result = {};
  if (typeof body !== 'string' || body === '') {
    return result;
  }

  body.split('&').forEach(pair => {
    if (!pair) return;
    const [rawKey, rawValue] = pair.split('=');
    const key = decodeURIComponent((rawKey || '').replace(/\+/g, ' '));
    const value = decodeURIComponent((rawValue || '').replace(/\+/g, ' '));
    result[key] = value;
  });

  return result;
}

function createCorsResponse() {
  return ContentService.createTextOutput('')
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeaders({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
}

function lookupElement(name) {
  const element = chemicalElements[name];
  if (element) {
    return element;
  }
  return null;
}

function getSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Timestamp', 'Element Name (CN)', 'Element Name (EN)', 'Atomic Number']);
  }
  return sheet;
}

function loadHistory() {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) {
    return [];
  }

  return values.slice(1).map(row => ({
    timestamp: Utilities.formatDate(new Date(row[0]), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'),
    elementName: row[1],
    elementEnglish: row[2],
    atomicNumber: row[3]
  })).reverse();
}

function createJsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
}
