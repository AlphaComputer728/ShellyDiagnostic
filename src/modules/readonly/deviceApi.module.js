module.exports = {
  id: 'safe.device-api',
  title: 'Device API',
  category: 'safe',
  description: 'Checks whether the Shelly local API responds and whether Gen2+ RPC calls are available.',
  requires: () => true,
  async run({ snapshot, capabilities }) {
    const details = [];
    const shellyResponse = snapshot.rawResponses['/shelly'];

    if (!snapshot.shelly) {
      return {
        status: 'fail',
        summary: 'Could not reach /shelly.',
        details: snapshot.errors.map((error) => `${error.step}: ${error.message}`)
      };
    }

    details.push(`/shelly responded in ${shellyResponse?.durationMs ?? 'unknown'} ms.`);
    details.push(`Generation detected: ${snapshot.shelly.gen ?? 'unknown'}.`);
    details.push(`Device ID: ${snapshot.shelly.id ?? snapshot.deviceInfo?.id ?? 'unknown'}.`);

    const authEnabled = snapshot.deviceInfo?.auth_en ?? snapshot.shelly?.auth_en;
    if (authEnabled === true) details.push('Authentication is enabled. Some diagnostics may require credentials.');
    if (authEnabled === false) details.push('Authentication is not enabled.');

    if (capabilities.isGen2Plus) {
      const rpcErrors = snapshot.errors.filter((error) => error.step.startsWith('Shelly.'));
      if (rpcErrors.length === 0) {
        details.push('Gen2+ RPC calls responded successfully.');
        return {
          status: 'pass',
          summary: 'Device detected and RPC API is responding.',
          details
        };
      }

      return {
        status: 'warning',
        summary: 'Device detected, but one or more RPC calls failed.',
        details: details.concat(rpcErrors.map((error) => `${error.step}: ${error.message}`))
      };
    }

    return {
      status: 'warning',
      summary: 'Device detected, but it does not look like Gen2+ RPC.',
      details: details.concat('The app has only basic Gen1 fallback support.')
    };
  }
};
