function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function firstLightId(capabilities) {
  return capabilities.ids('light')[0];
}

async function getLightStatus(client, id) {
  const response = await client.rpc('Light.GetStatus', { id });
  return response.body?.result || response.body;
}

async function setLight(client, id, params) {
  const response = await client.rpc('Light.Set', { id, ...params });
  return response.body?.result || response.body;
}

module.exports = {
  id: 'active.light-dimmer',
  title: 'Light / Dimmer Output Test',
  category: 'active',
  description: 'Turns a light output on and tests brightness levels, then restores the original state.',
  warning: 'Only run this if the connected lamp/load supports dimming.',
  optionsSchema: {
    componentId: { type: 'number', label: 'Light ID', default: 0 },
    confirmDimmableLoad: { type: 'boolean', label: 'I confirm the connected load supports dimming', default: false },
    holdMs: { type: 'number', label: 'Hold time per level in milliseconds', default: 700 }
  },
  requires: ({ capabilities }) => capabilities.hasComponent('light') && capabilities.hasMethod('Light.Set'),
  async run({ client, capabilities }, options = {}) {
    if (!options.confirmDimmableLoad) {
      return {
        status: 'warning',
        summary: 'Dimmer test was skipped because the dimmable-load confirmation was not checked.',
        details: ['This prevents accidentally testing a non-dimmable load.']
      };
    }

    const id = Number.isFinite(Number(options.componentId)) ? Number(options.componentId) : firstLightId(capabilities);
    const holdMs = Math.max(200, Math.min(Number(options.holdMs || 700), 5000));
    const details = [];
    const before = await getLightStatus(client, id);
    details.push(`Initial light:${id} output=${Boolean(before.output)}, brightness=${before.brightness ?? 'unknown'}.`);

    let restoreError = null;
    try {
      await setLight(client, id, { on: true, brightness: 25 });
      await sleep(holdMs);
      const at25 = await getLightStatus(client, id);
      details.push(`At 25%: output=${Boolean(at25.output)}, brightness=${at25.brightness ?? 'unknown'}.`);

      await setLight(client, id, { on: true, brightness: 75 });
      await sleep(holdMs);
      const at75 = await getLightStatus(client, id);
      details.push(`At 75%: output=${Boolean(at75.output)}, brightness=${at75.brightness ?? 'unknown'}.`);

      const changed = Boolean(at25.output) === true && Boolean(at75.output) === true;
      if (!changed) {
        return {
          status: 'fail',
          summary: 'Light commands were sent but output did not report ON.',
          details
        };
      }
    } finally {
      try {
        const restoreParams = { on: Boolean(before.output) };
        if (before.brightness !== undefined) restoreParams.brightness = before.brightness;
        await setLight(client, id, restoreParams);
        await sleep(250);
      } catch (error) {
        restoreError = error;
      }
    }

    if (restoreError) {
      return {
        status: 'warning',
        summary: 'Light responded, but restoring the original state failed.',
        details: details.concat(`Restore error: ${restoreError.message}`)
      };
    }

    return {
      status: 'pass',
      summary: 'Light/dimmer output responded and original state was restored.',
      details
    };
  }
};
