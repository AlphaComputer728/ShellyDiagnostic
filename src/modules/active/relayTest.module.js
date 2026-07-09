function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function firstSwitchId(capabilities) {
  return capabilities.ids('switch')[0];
}

async function getSwitchStatus(client, id) {
  const response = await client.rpc('Switch.GetStatus', { id });
  return response.body?.result || response.body;
}

async function setSwitch(client, id, on) {
  const response = await client.rpc('Switch.Set', { id, on });
  return response.body?.result || response.body;
}

module.exports = {
  id: 'active.relay-click',
  title: 'Relay / Switch Click Test',
  category: 'active',
  description: 'Turns a relay output on/off and restores the original state.',
  warning: 'This test may turn the connected appliance on or off. Make sure the load is safe.',
  optionsSchema: {
    componentId: { type: 'number', label: 'Switch ID', default: 0 },
    allowTurnOffWhenAlreadyOn: { type: 'boolean', label: 'Allow turning OFF if relay is currently ON', default: false },
    holdMs: { type: 'number', label: 'Hold time in milliseconds', default: 700 }
  },
  requires: ({ capabilities }) => capabilities.hasComponent('switch') && capabilities.hasMethod('Switch.Set'),
  async run({ client, capabilities }, options = {}) {
    const id = Number.isFinite(Number(options.componentId)) ? Number(options.componentId) : firstSwitchId(capabilities);
    const holdMs = Math.max(200, Math.min(Number(options.holdMs || 700), 5000));
    const details = [];

    const before = await getSwitchStatus(client, id);
    const initialOutput = Boolean(before.output);
    details.push(`Initial switch:${id} output=${initialOutput}.`);

    if (initialOutput && !options.allowTurnOffWhenAlreadyOn) {
      return {
        status: 'warning',
        summary: 'Relay is already ON, so the app did not turn it OFF by default.',
        details: details.concat('Enable the “allow turning OFF” option to test an already-on relay.')
      };
    }

    const target = !initialOutput;
    let restoreError = null;

    try {
      await setSwitch(client, id, target);
      await sleep(holdMs);
      const afterCommand = await getSwitchStatus(client, id);
      details.push(`After command: output=${Boolean(afterCommand.output)}.`);

      if (Boolean(afterCommand.output) !== target) {
        return {
          status: 'fail',
          summary: 'Relay command was sent but the status did not change as expected.',
          details
        };
      }
    } finally {
      try {
        await setSwitch(client, id, initialOutput);
        await sleep(250);
      } catch (error) {
        restoreError = error;
      }
    }

    if (restoreError) {
      return {
        status: 'warning',
        summary: 'Relay changed state, but restoring the original state failed.',
        details: details.concat(`Restore error: ${restoreError.message}`)
      };
    }

    const finalStatus = await getSwitchStatus(client, id);
    details.push(`Final restored output=${Boolean(finalStatus.output)}.`);

    return {
      status: Boolean(finalStatus.output) === initialOutput ? 'pass' : 'warning',
      summary: Boolean(finalStatus.output) === initialOutput
        ? 'Relay responded and original state was restored.'
        : 'Relay responded, but final state differs from the original state.',
      details
    };
  }
};
