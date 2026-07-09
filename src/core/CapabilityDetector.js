function parseComponentKey(key) {
  const [type, idText] = key.split(':');
  return {
    key,
    type,
    id: idText === undefined ? null : Number(idText)
  };
}

function isComponentKey(key) {
  return /^[a-zA-Z0-9_]+:\d+$/.test(key);
}

function numericValue(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function collectComponentKeys(status = {}, config = {}) {
  const keys = new Set();
  for (const key of Object.keys(status || {})) {
    if (isComponentKey(key)) keys.add(key);
  }
  for (const key of Object.keys(config || {})) {
    if (isComponentKey(key)) keys.add(key);
  }
  return [...keys].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function groupComponents(componentKeys) {
  const grouped = {};
  for (const key of componentKeys) {
    const parsed = parseComponentKey(key);
    if (!grouped[parsed.type]) grouped[parsed.type] = [];
    grouped[parsed.type].push(parsed.id);
  }
  return grouped;
}

function normalizeMethods(methodResponse) {
  if (!methodResponse) return [];
  const body = methodResponse.body || methodResponse;
  if (Array.isArray(body?.methods)) return body.methods;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.result?.methods)) return body.result.methods;
  return [];
}

function getPowerReadings(status = {}) {
  const readings = [];
  for (const [key, value] of Object.entries(status || {})) {
    if (!isComponentKey(key) || !value || typeof value !== 'object') continue;

    const hasPowerLikeData = [
      'voltage',
      'current',
      'apower',
      'power',
      'freq',
      'frequency',
      'pf',
      'aenergy',
      'ret_aenergy'
    ].some((field) => value[field] !== undefined);

    if (hasPowerLikeData) {
      readings.push({ key, ...value });
    }
  }
  return readings;
}

function getTemperatures(status = {}) {
  const temps = [];

  for (const [key, value] of Object.entries(status || {})) {
    if (!value || typeof value !== 'object') continue;

    if (value.temperature && typeof value.temperature === 'object') {
      if (numericValue(value.temperature.tC)) temps.push({ key, celsius: value.temperature.tC });
      if (numericValue(value.temperature.tF)) temps.push({ key, fahrenheit: value.temperature.tF });
    }

    if (numericValue(value.temp)) temps.push({ key, celsius: value.temp });
    if (numericValue(value.temperature)) temps.push({ key, celsius: value.temperature });
  }

  return temps;
}

function detectCapabilities(snapshot = {}) {
  const status = snapshot.status || {};
  const config = snapshot.config || {};
  const componentKeys = collectComponentKeys(status, config);
  const componentsByType = groupComponents(componentKeys);
  const methods = normalizeMethods(snapshot.methods);
  const methodSet = new Set(methods);

  return {
    componentKeys,
    componentsByType,
    methods,
    hasComponent(type) {
      return Array.isArray(componentsByType[type]) && componentsByType[type].length > 0;
    },
    ids(type) {
      return componentsByType[type] || [];
    },
    hasMethod(method) {
      return methodSet.has(method);
    },
    powerReadings: getPowerReadings(status),
    temperatures: getTemperatures(status),
    isGen2Plus: Number(snapshot.shelly?.gen || snapshot.deviceInfo?.gen || 0) >= 2
  };
}

module.exports = {
  detectCapabilities,
  parseComponentKey,
  isComponentKey,
  getPowerReadings,
  getTemperatures
};
