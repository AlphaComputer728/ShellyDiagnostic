function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function firstInputId(capabilities) {
  return capabilities.ids('input')[0];
}

function stateFromInputStatus(status) {
  if (status.state !== undefined) return status.state;
  if (status.input !== undefined) return status.input;
  if (status.percent !== undefined) return status.percent;
  return JSON.stringify(status);
}

async function getInputStatus(client, id) {
  const response = await client.rpc('Input.GetStatus', { id });
  return response.body?.result || response.body;
}

module.exports = {
  id: 'active.input-change',
  title: 'Input Change Test',
  category: 'active',
  description: 'Waits for the user to press/toggle the physical input and checks whether the input state changes.',
  warning: 'This test does not change outputs, but it requires a physical button/switch action.',
  optionsSchema: {
    componentId: { type: 'number', label: 'Input ID', default: 0 },
    durationMs: { type: 'number', label: 'Wait time in milliseconds', default: 10000 }
  },
  requires: ({ capabilities }) => capabilities.hasComponent('input') && capabilities.hasMethod('Input.GetStatus'),
  async run({ client, capabilities }, options = {}) {
    const id = Number.isFinite(Number(options.componentId)) ? Number(options.componentId) : firstInputId(capabilities);
    const durationMs = Math.max(2000, Math.min(Number(options.durationMs || 10000), 30000));
    const intervalMs = 400;
    const startedAt = Date.now();
    const details = [];

    const initialStatus = await getInputStatus(client, id);
    const initialState = stateFromInputStatus(initialStatus);
    details.push(`Initial input:${id} state=${initialState}.`);
    details.push(`Waiting up to ${durationMs} ms for an input change.`);

    while (Date.now() - startedAt < durationMs) {
      await sleep(intervalMs);
      const currentStatus = await getInputStatus(client, id);
      const currentState = stateFromInputStatus(currentStatus);
      if (currentState !== initialState) {
        details.push(`Detected new state=${currentState}.`);
        return {
          status: 'pass',
          summary: 'Input state changed successfully.',
          details
        };
      }
    }

    return {
      status: 'warning',
      summary: 'No input change was detected during the test window.',
      details: details.concat([
        'Possible causes: switch was not pressed, input is not wired, wrong input mode, or input hardware problem.'
      ])
    };
  }
};
