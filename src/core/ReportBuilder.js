function statusIcon(status) {
  return {
    pass: 'PASS',
    warning: 'WARN',
    fail: 'FAIL',
    info: 'INFO',
    skipped: 'SKIP',
    not_applicable: 'N/A'
  }[status] || String(status || 'INFO').toUpperCase();
}

function buildHumanReport({ targetIp, snapshot, safeResults = [], activeResults = [] }) {
  const lines = [];
  const shelly = snapshot?.shelly || {};
  const deviceInfo = snapshot?.deviceInfo || {};
  const caps = snapshot?.capabilities || {};

  lines.push('Shelly Diagnostic Report');
  lines.push('========================');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Target IP: ${targetIp || 'unknown'}`);
  lines.push('');

  lines.push('Device');
  lines.push('------');
  lines.push(`Name: ${deviceInfo.name || shelly.name || 'unknown'}`);
  lines.push(`ID: ${deviceInfo.id || shelly.id || 'unknown'}`);
  lines.push(`Model: ${deviceInfo.model || shelly.model || shelly.app || 'unknown'}`);
  lines.push(`Generation: ${deviceInfo.gen || shelly.gen || 'unknown'}`);
  lines.push(`MAC: ${deviceInfo.mac || shelly.mac || 'unknown'}`);
  lines.push(`Firmware version: ${deviceInfo.ver || shelly.ver || 'unknown'}`);
  lines.push(`Firmware ID: ${deviceInfo.fw_id || shelly.fw_id || 'unknown'}`);
  lines.push(`Build ID: ${deviceInfo.build_id || shelly.build_id || snapshot?.status?.sys?.build_id || 'unknown'}`);
  lines.push(`Authentication enabled: ${deviceInfo.auth_en ?? shelly.auth_en ?? 'unknown'}`);
  lines.push('');

  lines.push('Detected components');
  lines.push('-------------------');
  if (caps.componentKeys?.length) {
    for (const key of caps.componentKeys) lines.push(`- ${key}`);
  } else {
    lines.push('- None detected');
  }
  lines.push('');

  lines.push('Safe diagnostics');
  lines.push('----------------');
  for (const result of safeResults) {
    lines.push(`[${statusIcon(result.status)}] ${result.title}: ${result.summary}`);
    for (const detail of result.details || []) lines.push(`  - ${detail}`);
  }
  lines.push('');

  lines.push('Active tests');
  lines.push('------------');
  if (activeResults.length === 0) {
    lines.push('- No active tests were run.');
  } else {
    for (const result of activeResults) {
      lines.push(`[${statusIcon(result.status)}] ${result.title}: ${result.summary}`);
      for (const detail of result.details || []) lines.push(`  - ${detail}`);
    }
  }
  lines.push('');

  lines.push('Snapshot errors');
  lines.push('---------------');
  if (snapshot?.errors?.length) {
    for (const error of snapshot.errors) lines.push(`- ${error.step}: ${error.message}`);
  } else {
    lines.push('- None');
  }

  return lines.join('\n');
}

function buildJsonReport(data) {
  return JSON.stringify({
    generatedAt: new Date().toISOString(),
    ...data
  }, null, 2);
}

module.exports = {
  buildHumanReport,
  buildJsonReport
};
