module.exports = {
  id: 'safe.health',
  title: 'Internal Health',
  category: 'safe',
  description: 'Checks uptime, restart reason, temperature, and visible error flags.',
  requires: ({ snapshot }) => Boolean(snapshot.status),
  async run({ snapshot, capabilities }) {
    const details = [];
    let status = 'pass';
    const sys = snapshot.status?.sys || {};

    if (sys.uptime !== undefined) details.push(`Uptime: ${sys.uptime} seconds.`);
    if (sys.restart_required !== undefined) details.push(`Restart required: ${sys.restart_required}.`);
    if (sys.last_sync_ts !== undefined) details.push(`Last time sync timestamp: ${sys.last_sync_ts}.`);
    if (sys.ram_size !== undefined) details.push(`RAM size: ${sys.ram_size}.`);
    if (sys.ram_free !== undefined) details.push(`RAM free: ${sys.ram_free}.`);
    if (sys.fs_size !== undefined) details.push(`Filesystem size: ${sys.fs_size}.`);
    if (sys.fs_free !== undefined) details.push(`Filesystem free: ${sys.fs_free}.`);

    if (capabilities.temperatures.length) {
      for (const temperature of capabilities.temperatures) {
        const display = temperature.celsius !== undefined
          ? `${temperature.celsius} °C`
          : `${temperature.fahrenheit} °F`;
        details.push(`${temperature.key} temperature: ${display}.`);
        if (temperature.celsius !== undefined && temperature.celsius >= 75) status = 'warning';
      }
    } else {
      details.push('No internal temperature values found in status.');
    }

    const errorDetails = [];
    for (const [key, value] of Object.entries(snapshot.status || {})) {
      if (!value || typeof value !== 'object') continue;
      if (Array.isArray(value.errors) && value.errors.length) errorDetails.push(`${key}: ${value.errors.join(', ')}`);
      if (value.error) errorDetails.push(`${key}: ${value.error}`);
    }

    if (errorDetails.length) {
      status = 'warning';
      details.push('Reported component errors:');
      details.push(...errorDetails);
    }

    return {
      status,
      summary: status === 'pass' ? 'No obvious internal health problems found.' : 'Warnings found in internal health data.',
      details
    };
  }
};
