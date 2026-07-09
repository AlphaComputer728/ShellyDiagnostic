module.exports = {
  id: 'safe.wifi',
  title: 'Wi-Fi / AP Mode',
  category: 'safe',
  description: 'Reads Wi-Fi status/configuration and scans nearby networks if supported.',
  requires: ({ capabilities }) => capabilities.isGen2Plus,
  async run({ client, capabilities }) {
    const details = [];
    const warnings = [];
    let status = 'pass';

    async function tryRpc(method, params) {
      try {
        const response = await client.rpc(method, params);
        return response.body?.result || response.body;
      } catch (error) {
        warnings.push(`${method}: ${error.message}`);
        return null;
      }
    }

    const wifiStatus = await tryRpc('Wifi.GetStatus');
    const wifiConfig = await tryRpc('Wifi.GetConfig');

    if (wifiStatus) {
      details.push(`STA connected: ${wifiStatus.sta_ip ? 'yes' : 'no'}.`);
      details.push(`STA IP: ${wifiStatus.sta_ip || 'none'}.`);
      if (wifiStatus.rssi !== undefined) details.push(`RSSI: ${wifiStatus.rssi} dBm.`);
    }

    if (wifiConfig) {
      const ap = wifiConfig.ap || {};
      const sta = wifiConfig.sta || {};
      details.push(`AP enabled: ${ap.enable ?? 'unknown'}.`);
      details.push(`AP SSID: ${ap.ssid || 'unknown'}.`);
      details.push(`STA enabled: ${sta.enable ?? 'unknown'}.`);
      details.push(`Configured STA SSID: ${sta.ssid || 'not configured'}.`);
      if (ap.is_open === true) {
        status = 'warning';
        details.push('Security warning: AP appears to be open.');
      }
    }

    if (capabilities.hasMethod('Wifi.ListAPClients')) {
      const clients = await tryRpc('Wifi.ListAPClients');
      if (Array.isArray(clients)) details.push(`AP clients connected: ${clients.length}.`);
      else if (Array.isArray(clients?.clients)) details.push(`AP clients connected: ${clients.clients.length}.`);
    }

    if (capabilities.hasMethod('Wifi.Scan')) {
      const scan = await tryRpc('Wifi.Scan');
      const networks = Array.isArray(scan?.results) ? scan.results : Array.isArray(scan) ? scan : [];
      if (networks.length) details.push(`Nearby Wi-Fi networks found: ${networks.length}.`);
    }

    if (warnings.length) {
      status = status === 'pass' ? 'warning' : status;
      details.push(...warnings);
    }

    return {
      status,
      summary: wifiStatus || wifiConfig ? 'Wi-Fi information was read.' : 'Could not read Wi-Fi information.',
      details
    };
  }
};
