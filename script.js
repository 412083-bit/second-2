const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwbWHUqaP8I_d6aySMw7_Av8_mQcmn1IK4Lzz8cWfI8FBHhfNQ_uh_fWYZbwAPdXt4H/exec'
//                       https://script.google.com/macros/s/AKfycbwbWHUqaP8I_d6aySMw7_Av8_mQcmn1IK4Lzz8cWfI8FBHhfNQ_uh_fWYZbwAPdXt4H/exec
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
  '鋁': { english: 'Aluminium', atomic: 13 },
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

const elements = {
  elementName: document.getElementById('elementName'),
  elementEnglish: document.getElementById('elementEnglish'),
  atomicNumber: document.getElementById('atomicNumber'),
  queryBtn: document.getElementById('queryBtn'),
  submitBtn: document.getElementById('submitBtn'),
  resultMessage: document.getElementById('resultMessage'),
  historyList: document.getElementById('historyList')
};

async function callGasApi(params = {}, method = 'GET') {
  if (GAS_WEB_APP_URL.includes('YOUR_SCRIPT_ID')) {
    throw new Error('請先在 script.js 中設置正確的 GAS_WEB_APP_URL。');
  }

  const options = {
    method,
    mode: 'cors',
    credentials: 'omit',
    headers: {}
  };

  const queryString = new URLSearchParams(params).toString();
  const url = method === 'GET'
    ? `${GAS_WEB_APP_URL}${queryString ? `?${queryString}` : ''}`
    : GAS_WEB_APP_URL;

  if (method !== 'GET') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(params);
  }

  try {
    const response = await fetch(url, options);
    const rawText = await response.text();
    const contentType = (response.headers.get('content-type') || '').toLowerCase();

    if (!response.ok) {
      throw new Error(
        `API 請求失敗 (${response.status})。URL: ${url}\n回應內容: ${rawText || response.statusText}`
      );
    }

    if (!rawText) {
      return {};
    }

    if (contentType.includes('text/html') || rawText.trim().startsWith('<')) {
      throw new Error(
        `後端回傳不是 JSON。請確認你使用的是正確的 Web App URL，且已重新部署。URL: ${url}`
      );
    }

    try {
      return JSON.parse(rawText);
    } catch (error) {
      const preview = rawText.slice(0, 180);
      throw new Error(`後端回傳不是有效 JSON：${preview} (URL: ${url})`);
    }
  } catch (error) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error(
        `瀏覽器被 CORS 攔截。請確認 Apps Script 已重新部署為 Web App，且前端使用的是最新的 URL。\n目前 URL: ${GAS_WEB_APP_URL}`
      );
    }
    throw error;
  }
}

function explainApiError(response) {
  if (!response || typeof response !== 'object') {
    return 'API 回應格式錯誤。';
  }

  if (response.error === '不支援的 action。') {
    return '目前 Apps Script 部署版本可能還沒更新，請重新部署 Web App 後再試一次。';
  }

  if (response.error && typeof response.error === 'string') {
    return response.error;
  }

  return 'API 回應發生錯誤。';
}

function setResult(message, type = 'info') {
  elements.resultMessage.textContent = message;
  elements.resultMessage.style.color = type === 'success' ? '#166534' : type === 'danger' ? '#b91c1c' : '#334155';
}

async function queryElement() {
  const name = elements.elementName.value.trim();
  if (!name) {
    setResult('請先輸入元素名稱。', 'danger');
    return;
  }

  const localData = chemicalElements[name];
  if (localData) {
    elements.elementEnglish.value = localData.english;
    elements.atomicNumber.value = localData.atomic;
    setResult(`已查詢到 ${name}：${localData.english} (原子序數：${localData.atomic})`, 'success');
    return;
  }

  try {
    const response = await callGasApi({ action: 'lookup', name });
    if (response.success && response.english && response.atomic != null) {
      elements.elementEnglish.value = response.english;
      elements.atomicNumber.value = response.atomic;
      setResult('已從 GAS API 查詢到元素資訊。', 'success');
    } else {
      setResult(explainApiError(response) || '找不到此元素；請檢查名稱是否正確。', 'danger');
    }
  } catch (error) {
    console.error(error);
    setResult(error.message, 'danger');
  }
}

function validateInputs() {
  const name = elements.elementName.value.trim();
  const english = elements.elementEnglish.value.trim();
  const atomic = elements.atomicNumber.value.trim();

  if (!name) {
    setResult('請輸入元素名稱。', 'danger');
    return null;
  }
  if (!english) {
    setResult('請先查詢元素資訊。', 'danger');
    return null;
  }
  if (!atomic) {
    setResult('請先查詢元素資訊。', 'danger');
    return null;
  }

  return { name, english, atomic };
}

async function submitRecord() {
  const values = validateInputs();
  if (!values) return;

  const payload = {
    action: 'save',
    elementName: values.name,
    elementEnglish: values.english,
    atomicNumber: values.atomic
  };

  try {
    const response = await callGasApi(payload, 'GET');

    if (response.success) {
      setResult('紀錄已成功送出到 Google Sheet。', 'success');
      await loadHistory();
    } else {
      setResult(explainApiError(response), 'danger');
    }
  } catch (error) {
    console.error(error);
    setResult(error.message || '送出紀錄時發生未知錯誤。', 'danger');
  }
}

async function loadHistory() {
  try {
    const response = await callGasApi({ action: 'history' });
    if (!response.success) {
      setResult(explainApiError(response) || '無法載入歷史紀錄。', 'danger');
      return;
    }

    const rows = response.data || [];
    elements.historyList.innerHTML = rows.length
      ? rows.map(row => `
          <tr>
            <td>${row.timestamp}</td>
            <td>${row.elementName}</td>
            <td>${row.elementEnglish}</td>
            <td>${row.atomicNumber}</td>
          </tr>
        `).join('')
      : '<tr><td colspan="4">目前尚無紀錄。</td></tr>';
  } catch (error) {
    console.error(error);
    elements.historyList.innerHTML = '<tr><td colspan="4">載入紀錄時發生錯誤。</td></tr>';
  }
}

function attachEvents() {
  elements.queryBtn.addEventListener('click', queryElement);
  elements.submitBtn.addEventListener('click', submitRecord);
}

attachEvents();
loadHistory();
