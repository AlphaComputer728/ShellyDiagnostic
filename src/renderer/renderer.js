const state = {
  targetIp: '192.168.33.1',
  snapshot: null,
  capabilities: null,
  safeResults: [],
  activeTests: [],
  activeResults: [],
  reportText: '',
  reportJson: '{}'
};

const elements = {
  targetIp: document.getElementById('targetIp'),
  detectBtn: document.getElementById('detectBtn'),
  runSafeBtn: document.getElementById('runSafeBtn'),
  runSafeBtn2: document.getElementById('runSafeBtn2'),
  loadActiveBtn: document.getElementById('loadActiveBtn'),
  loadActiveBtn2: document.getElementById('loadActiveBtn2'),
  deviceTitle: document.getElementById('deviceTitle'),
  deviceSubtitle: document.getElementById('deviceSubtitle'),
  overallBadge: document.getElementById('overallBadge'),
  overviewGrid: document.getElementById('overviewGrid'),
  safeResults: document.getElementById('safeResults'),
  activeTests: document.getElementById('activeTests'),
  activeResults: document.getElementById('activeResults'),
  reportText: document.getElementById('reportText'),
  rawJson: document.getElementById('rawJson'),
  copyReportBtn: document.getElementById('copyReportBtn'),
  saveTextReportBtn: document.getElementById('saveTextReportBtn'),
  saveJsonReportBtn: document.getElementById('saveJsonReportBtn'),
  toast: document.getElementById('toast')
};

function targetIp() {
  return elements.targetIp.value.trim() || '192.168.33.1';
}

function setBusy(buttons, busy) {
  for (const button of buttons) button.disabled = busy;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove('hidden');
  setTimeout(() => elements.toast.classList.add('hidden'), 2600);
}

function statusLabel(status) {
  return ({
    pass: 'PASS',
    warning: 'WARN',
    fail: 'FAIL',
    info: 'INFO',
    skipped: 'SKIP',
    not_applicable: 'N/A'
  })[status] || 'INFO';
}

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function updateStateFromResponse(response) {
  if (!response) return;
  if (response.snapshot) state.snapshot = response.snapshot;
  if (response.capabilities) state.capabilities = response.capabilities;
  if (response.safeResults) state.safeResults = response.safeResults;
  if (response.activeTests) state.activeTests = response.activeTests;
  if (response.activeResult) state.activeResults.unshift(response.activeResult);
  if (response.reportText) state.reportText = response.reportText;
  if (response.reportJson) state.reportJson = response.reportJson;
}

function renderAll() {
  renderOverview();
  renderSafeResults();
  renderActiveTests();
  renderActiveResults();
  renderReport();
  renderRawJson();
}

function renderOverview() {
  const shelly = state.snapshot?.shelly || {};
  const info = state.snapshot?.deviceInfo || {};
  const caps = state.capabilities || {};

  if (!state.snapshot) {
    elements.deviceTitle.textContent = 'No device detected yet';
    elements.deviceSubtitle.textContent = 'Connect your computer to the Shelly AP, then click Detect Device.';
    elements.overallBadge.textContent = 'Idle';
    elements.overallBadge.className = 'badge neutral';
    elements.overviewGrid.innerHTML = '';
    return;
  }

  const model = info.model || shelly.model || shelly.app || 'Unknown model';
  const name = info.name || shelly.name || shelly.id || 'Shelly device';
  elements.deviceTitle.textContent = `${name}`;
  elements.deviceSubtitle.textContent = `${model} · Gen ${info.gen || shelly.gen || 'unknown'} · ${state.targetIp}`;

  const hasErrors = Array.isArray(state.snapshot.errors) && state.snapshot.errors.length > 0;
  const detected = Boolean(state.snapshot.shelly);
  elements.overallBadge.textContent = detected ? (hasErrors ? 'Detected with warnings' : 'Detected') : 'Not detected';
  elements.overallBadge.className = `badge ${detected ? (hasErrors ? 'warning' : 'pass') : 'fail'}`;

  const metrics = [
    ['Model', model],
    ['Generation', info.gen || shelly.gen || 'unknown'],
    ['Firmware', info.ver || shelly.ver || 'unknown'],
    ['Firmware ID', info.fw_id || shelly.fw_id || 'unknown'],
    ['Build ID', info.build_id || shelly.build_id || state.snapshot?.status?.sys?.build_id || 'unknown'],
    ['Device ID', info.id || shelly.id || 'unknown'],
    ['MAC', info.mac || shelly.mac || 'unknown'],
    ['Auth', String(info.auth_en ?? shelly.auth_en ?? 'unknown')],
    ['Components', caps.componentKeys?.length || 0],
    ['Power readings', caps.powerReadings?.length || 0]
  ];

  elements.overviewGrid.innerHTML = metrics.map(([label, value]) => `
    <div class="metric-card">
      <div class="label">${escapeHtml(label)}</div>
      <div class="value">${escapeHtml(value)}</div>
    </div>
  `).join('');
}

function renderSafeResults() {
  if (!state.safeResults.length) {
    elements.safeResults.className = 'results-list empty-state';
    elements.safeResults.textContent = 'No diagnostics run yet.';
    return;
  }

  elements.safeResults.className = 'results-list';
  elements.safeResults.innerHTML = state.safeResults.map(renderResultCard).join('');
}

function renderResultCard(result) {
  const details = (result.details || []).map((detail) => `<li>${escapeHtml(detail)}</li>`).join('');
  return `
    <article class="result-card">
      <div class="result-header">
        <div>
          <h3>${escapeHtml(result.title)}</h3>
          <p>${escapeHtml(result.summary || '')}</p>
        </div>
        <span class="badge ${escapeHtml(result.status)}">${statusLabel(result.status)}</span>
      </div>
      ${details ? `<ul>${details}</ul>` : ''}
    </article>
  `;
}

function renderActiveTests() {
  if (!state.activeTests.length) {
    elements.activeTests.className = 'results-list empty-state';
    elements.activeTests.textContent = 'No active tests loaded yet.';
    return;
  }

  elements.activeTests.className = 'results-list';
  elements.activeTests.innerHTML = state.activeTests.map((test) => {
    const options = Object.entries(test.optionsSchema || {}).map(([key, schema]) => {
      if (schema.type === 'boolean') {
        return `
          <label class="option-field checkbox">
            <input type="checkbox" data-test-id="${escapeHtml(test.id)}" data-option-key="${escapeHtml(key)}" ${schema.default ? 'checked' : ''} />
            <span>${escapeHtml(schema.label || key)}</span>
          </label>
        `;
      }
      return `
        <div class="option-field">
          <label>${escapeHtml(schema.label || key)}</label>
          <input type="number" data-test-id="${escapeHtml(test.id)}" data-option-key="${escapeHtml(key)}" value="${escapeHtml(schema.default ?? '')}" />
        </div>
      `;
    }).join('');

    return `
      <article class="test-card">
        <div class="test-header">
          <div>
            <h3>${escapeHtml(test.title)}</h3>
            <p>${escapeHtml(test.description || '')}</p>
          </div>
          <button data-run-test="${escapeHtml(test.id)}">Run Test</button>
        </div>
        ${test.warning ? `<div class="warning-box"><strong>Warning:</strong> ${escapeHtml(test.warning)}</div>` : ''}
        ${options ? `<div class="options-grid">${options}</div>` : ''}
      </article>
    `;
  }).join('');

  for (const button of elements.activeTests.querySelectorAll('[data-run-test]')) {
    button.addEventListener('click', () => runActiveTest(button.dataset.runTest));
  }
}

function collectOptions(testId) {
  const options = {};
  const fields = elements.activeTests.querySelectorAll(`[data-test-id="${CSS.escape(testId)}"]`);
  for (const field of fields) {
    const key = field.dataset.optionKey;
    if (field.type === 'checkbox') options[key] = field.checked;
    else if (field.type === 'number') options[key] = Number(field.value);
    else options[key] = field.value;
  }
  return options;
}

function renderActiveResults() {
  if (!state.activeResults.length) {
    elements.activeResults.className = 'results-list empty-state';
    elements.activeResults.textContent = 'No active test results yet.';
    return;
  }

  elements.activeResults.className = 'results-list';
  elements.activeResults.innerHTML = state.activeResults.map(renderResultCard).join('');
}

function renderReport() {
  elements.reportText.value = state.reportText || '';
}

function renderRawJson() {
  elements.rawJson.textContent = JSON.stringify({
    snapshot: state.snapshot,
    capabilities: state.capabilities,
    safeResults: state.safeResults,
    activeTests: state.activeTests,
    activeResults: state.activeResults
  }, null, 2);
}

function rebuildReportAfterActiveResult() {
  if (!state.snapshot) return;
  const lines = [];
  const shelly = state.snapshot.shelly || {};
  const info = state.snapshot.deviceInfo || {};
  const caps = state.capabilities || {};

  lines.push('Shelly Diagnostic Report');
  lines.push('========================');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Target IP: ${state.targetIp}`);
  lines.push('');
  lines.push('Device');
  lines.push('------');
  lines.push(`Name: ${info.name || shelly.name || 'unknown'}`);
  lines.push(`ID: ${info.id || shelly.id || 'unknown'}`);
  lines.push(`Model: ${info.model || shelly.model || shelly.app || 'unknown'}`);
  lines.push(`Generation: ${info.gen || shelly.gen || 'unknown'}`);
  lines.push(`MAC: ${info.mac || shelly.mac || 'unknown'}`);
  lines.push(`Firmware version: ${info.ver || shelly.ver || 'unknown'}`);
  lines.push(`Firmware ID: ${info.fw_id || shelly.fw_id || 'unknown'}`);
  lines.push(`Build ID: ${info.build_id || shelly.build_id || state.snapshot?.status?.sys?.build_id || 'unknown'}`);
  lines.push('');
  lines.push('Detected components');
  lines.push('-------------------');
  for (const key of caps.componentKeys || []) lines.push(`- ${key}`);
  lines.push('');
  lines.push('Safe diagnostics');
  lines.push('----------------');
  for (const result of state.safeResults) {
    lines.push(`[${statusLabel(result.status)}] ${result.title}: ${result.summary}`);
    for (const detail of result.details || []) lines.push(`  - ${detail}`);
  }
  lines.push('');
  lines.push('Active tests');
  lines.push('------------');
  if (!state.activeResults.length) lines.push('- No active tests were run.');
  for (const result of state.activeResults) {
    lines.push(`[${statusLabel(result.status)}] ${result.title}: ${result.summary}`);
    for (const detail of result.details || []) lines.push(`  - ${detail}`);
  }

  state.reportText = lines.join('\n');
  state.reportJson = JSON.stringify({
    generatedAt: new Date().toISOString(),
    targetIp: state.targetIp,
    snapshot: state.snapshot,
    capabilities: state.capabilities,
    safeResults: state.safeResults,
    activeResults: state.activeResults
  }, null, 2);
}

async function handleDetect() {
  state.targetIp = targetIp();
  setBusy([elements.detectBtn], true);
  try {
    const response = await window.shellyDiag.detectDevice({ targetIp: state.targetIp });
    updateStateFromResponse(response);
    showToast(state.snapshot?.shelly ? 'Device detected.' : 'No device detected.');
    renderAll();
  } catch (error) {
    showToast(error.message || String(error));
  } finally {
    setBusy([elements.detectBtn], false);
  }
}

async function runSafeDiagnostics() {
  state.targetIp = targetIp();
  setBusy([elements.runSafeBtn, elements.runSafeBtn2], true);
  try {
    const response = await window.shellyDiag.runSafeDiagnostics({ targetIp: state.targetIp });
    updateStateFromResponse(response);
    showToast('Safe diagnostics completed.');
    renderAll();
  } catch (error) {
    showToast(error.message || String(error));
  } finally {
    setBusy([elements.runSafeBtn, elements.runSafeBtn2], false);
  }
}

async function loadActiveTests() {
  state.targetIp = targetIp();
  setBusy([elements.loadActiveBtn, elements.loadActiveBtn2], true);
  try {
    const response = await window.shellyDiag.listActiveTests({ targetIp: state.targetIp });
    updateStateFromResponse(response);
    showToast(`${state.activeTests.length} active test(s) available.`);
    renderAll();
  } catch (error) {
    showToast(error.message || String(error));
  } finally {
    setBusy([elements.loadActiveBtn, elements.loadActiveBtn2], false);
  }
}

async function runActiveTest(testId) {
  state.targetIp = targetIp();
  const options = collectOptions(testId);
  try {
    const response = await window.shellyDiag.runActiveTest({
      targetIp: state.targetIp,
      testId,
      options
    });
    updateStateFromResponse(response);
    rebuildReportAfterActiveResult();
    showToast('Active test completed.');
    renderAll();
  } catch (error) {
    showToast(error.message || String(error));
  }
}

async function saveReport(format) {
  const content = format === 'json'
    ? state.reportJson || JSON.stringify({ snapshot: state.snapshot }, null, 2)
    : elements.reportText.value || state.reportText;

  if (!content) {
    showToast('No report to save yet.');
    return;
  }

  const result = await window.shellyDiag.saveReport({ content, format });
  if (result.saved) showToast(`Saved: ${result.filePath}`);
}

function setupTabs() {
  for (const tab of document.querySelectorAll('.tab')) {
    tab.addEventListener('click', () => {
      for (const item of document.querySelectorAll('.tab')) item.classList.remove('active');
      for (const panel of document.querySelectorAll('.tab-panel')) panel.classList.remove('active');
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  }
}

function setupEvents() {
  elements.detectBtn.addEventListener('click', handleDetect);
  elements.runSafeBtn.addEventListener('click', runSafeDiagnostics);
  elements.runSafeBtn2.addEventListener('click', runSafeDiagnostics);
  elements.loadActiveBtn.addEventListener('click', loadActiveTests);
  elements.loadActiveBtn2.addEventListener('click', loadActiveTests);
  elements.copyReportBtn.addEventListener('click', async () => {
    const text = elements.reportText.value || state.reportText;
    if (!text) return showToast('No report to copy yet.');
    await navigator.clipboard.writeText(text);
    showToast('Report copied.');
  });
  elements.saveTextReportBtn.addEventListener('click', () => saveReport('txt'));
  elements.saveJsonReportBtn.addEventListener('click', () => saveReport('json'));
}

setupTabs();
setupEvents();
renderAll();
