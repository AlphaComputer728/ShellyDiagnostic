function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function summarizeReading(reading) {
  const fields = ['voltage', 'current', 'apower', 'power', 'freq', 'frequency', 'pf'];
  return fields
    .filter((field) => reading[field] !== undefined)
    .map((field) => `${field}=${reading[field]}`)
    .join(', ');
}

module.exports = {
  id: 'active.power-meter-live',
  title: 'Live Power Meter Test',
  category: 'active',
  description: 'Refreshes metering values and verifies that numeric readings are present.',
  warning: 'This test is read-only. A 0 W reading is normal if no load is connected or the relay is off.',
  optionsSchema: {},
  requires: ({ capabilities }) => capabilities.powerReadings.length > 0,
  async run({ client, capabilities }) {
    const details = [];
    let freshStatus = null;

    try {
      const response = await client.rpc('Shelly.GetStatus');
      freshStatus = response.body?.result || response.body;
    } catch (_error) {
      freshStatus = null;
    }

    const readings = [];
    for (const reading of capabilities.powerReadings) {
      readings.push(freshStatus?.[reading.key] ? { key: reading.key, ...freshStatus[reading.key] } : reading);
    }

    let hasWarning = false;
    for (const reading of readings) {
      const hasNumeric = ['voltage', 'current', 'apower', 'power', 'freq', 'frequency', 'pf'].some((field) => isNumber(reading[field]));
      if (!hasNumeric) hasWarning = true;
      details.push(`${reading.key}: ${summarizeReading(reading) || 'no numeric readings'}`);

      const power = reading.apower ?? reading.power;
      if (power === 0) details.push(`${reading.key}: 0 W can be normal with no load or output off.`);
    }

    return {
      status: hasWarning ? 'warning' : 'pass',
      summary: hasWarning ? 'Some PM readings were missing numeric values.' : 'Power meter readings are present.',
      details
    };
  }
};
