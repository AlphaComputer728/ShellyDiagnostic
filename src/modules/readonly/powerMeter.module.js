function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

module.exports = {
  id: 'safe.power-meter',
  title: 'Power Meter Readings',
  category: 'safe',
  description: 'Checks that PM-capable components report numeric metering values.',
  requires: ({ capabilities }) => capabilities.powerReadings.length > 0,
  async run({ capabilities }) {
    const details = [];
    let status = 'pass';

    for (const reading of capabilities.powerReadings) {
      const fields = [];
      for (const field of ['voltage', 'current', 'apower', 'power', 'freq', 'frequency', 'pf']) {
        if (reading[field] !== undefined) fields.push(`${field}=${reading[field]}`);
      }

      const hasAnyNumeric = ['voltage', 'current', 'apower', 'power', 'freq', 'frequency', 'pf']
        .some((field) => isNumber(reading[field]));

      if (!hasAnyNumeric) status = 'warning';
      details.push(`${reading.key}: ${fields.join(', ') || 'metering fields present but no numeric values found'}`);
    }

    return {
      status,
      summary: `${capabilities.powerReadings.length} metering-capable component(s) found.`,
      details
    };
  }
};
