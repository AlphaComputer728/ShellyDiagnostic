module.exports = {
  id: 'safe.services',
  title: 'Services: Cloud / MQTT / Scripts / BLE',
  category: 'safe',
  description: 'Reads optional service status where components are present.',
  requires: ({ snapshot }) => Boolean(snapshot.status),
  async run({ snapshot }) {
    const details = [];
    const serviceKeys = ['cloud', 'mqtt', 'script', 'ble', 'ws', 'eth'];

    for (const key of serviceKeys) {
      if (snapshot.status[key] !== undefined || snapshot.config?.[key] !== undefined) {
        const status = snapshot.status[key];
        const config = snapshot.config?.[key];
        const parts = [];
        if (config?.enable !== undefined) parts.push(`enabled=${config.enable}`);
        if (status?.connected !== undefined) parts.push(`connected=${status.connected}`);
        if (status?.running !== undefined) parts.push(`running=${status.running}`);
        if (status?.enable !== undefined) parts.push(`status.enable=${status.enable}`);
        details.push(`${key}: ${parts.join(', ') || 'present'}`);
      }
    }

    if (!details.length) {
      return {
        status: 'info',
        summary: 'No optional service components were visible in the snapshot.',
        details: []
      };
    }

    return {
      status: 'info',
      summary: 'Optional service information collected.',
      details
    };
  }
};
