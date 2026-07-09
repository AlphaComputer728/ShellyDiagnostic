function getInstalledFirmware(snapshot = {}) {
  const shelly = snapshot.shelly || {};
  const info = snapshot.deviceInfo || {};
  const sys = snapshot.status?.sys || {};

  return {
    version: info.ver || shelly.ver || sys.fw_version || 'unknown',
    firmwareId: info.fw_id || shelly.fw_id || sys.fw_id || 'unknown',
    buildId: info.build_id || shelly.build_id || sys.build_id || 'unknown',
    app: info.app || shelly.app || 'unknown',
    profile: info.profile || shelly.profile || 'unknown',
    gen: info.gen || shelly.gen || 'unknown'
  };
}

function extractUpdateInfo(updateResult, snapshot = {}) {
  const sys = snapshot.status?.sys || {};

  // Shelly.CheckForUpdate returns an empty object when no update is available.
  // Some firmware versions also expose update data in sys.available_updates.
  const candidates = [];
  if (updateResult && typeof updateResult === 'object') candidates.push(updateResult);
  if (sys.available_updates && typeof sys.available_updates === 'object') candidates.push(sys.available_updates);

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== 'object') continue;
    if (Object.keys(candidate).length === 0) continue;

    const stable = candidate.stable || candidate.release || candidate.latest || candidate;
    const beta = candidate.beta;

    return {
      raw: candidate,
      stable,
      beta
    };
  }

  return null;
}

function describeUpdate(updateInfo) {
  if (!updateInfo) return [];

  const details = [];
  const stable = updateInfo.stable;
  const beta = updateInfo.beta;

  if (stable && typeof stable === 'object') {
    const version = stable.version || stable.ver || stable.fw_id || stable.id || 'unknown';
    details.push(`Available stable update: ${version}.`);
    if (stable.url) details.push('Stable firmware URL is reported by the device.');
  } else if (typeof stable === 'string') {
    details.push(`Available stable update: ${stable}.`);
  }

  if (beta && typeof beta === 'object') {
    const version = beta.version || beta.ver || beta.fw_id || beta.id || 'unknown';
    details.push(`Available beta update: ${version}.`);
  } else if (typeof beta === 'string') {
    details.push(`Available beta update: ${beta}.`);
  }

  return details;
}

module.exports = {
  id: 'safe.firmware',
  title: 'Firmware',
  category: 'safe',
  description: 'Shows installed firmware and checks whether the device reports an available update. It does not install firmware.',
  requires: ({ snapshot }) => Boolean(snapshot.shelly || snapshot.deviceInfo),
  async run({ client, snapshot, capabilities }) {
    const details = [];
    const installed = getInstalledFirmware(snapshot);

    details.push(`Installed version: ${installed.version}.`);
    details.push(`Firmware/build ID: ${installed.firmwareId}.`);
    details.push(`Build ID: ${installed.buildId}.`);
    details.push(`App: ${installed.app}.`);
    details.push(`Generation: ${installed.gen}.`);
    if (installed.profile !== 'unknown') details.push(`Profile: ${installed.profile}.`);

    let updateResult = null;
    let updateCheckError = null;

    if (capabilities.isGen2Plus) {
      const methodKnown = Array.isArray(capabilities.methods) && capabilities.methods.length > 0;
      const canCheck = capabilities.hasMethod('Shelly.CheckForUpdate') || !methodKnown;

      if (canCheck) {
        try {
          const response = await client.rpc('Shelly.CheckForUpdate');
          updateResult = response.body?.result || response.body || {};
        } catch (error) {
          updateCheckError = error;
        }
      } else {
        details.push('Shelly.CheckForUpdate is not listed by this device/user.');
      }
    } else {
      details.push('Firmware update check is only implemented for Gen2+ RPC devices.');
    }

    const updateInfo = extractUpdateInfo(updateResult, snapshot);

    if (updateInfo) {
      details.push(...describeUpdate(updateInfo));
      return {
        status: 'warning',
        summary: 'Firmware information read. The device reports that an update may be available.',
        details
      };
    }

    if (updateCheckError) {
      details.push(`Update check failed: ${updateCheckError.message || String(updateCheckError)}.`);
      details.push('This is common in AP mode before the device has internet access.');
      return {
        status: 'info',
        summary: 'Installed firmware was read, but update availability could not be checked.',
        details
      };
    }

    details.push('No firmware update was reported by the device.');
    return {
      status: 'pass',
      summary: 'Firmware information read successfully.',
      details
    };
  }
};

module.exports._helpers = {
  getInstalledFirmware,
  extractUpdateInfo,
  describeUpdate
};
