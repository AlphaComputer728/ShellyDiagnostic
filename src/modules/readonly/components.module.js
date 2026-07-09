module.exports = {
  id: 'safe.components',
  title: 'Component Inventory',
  category: 'safe',
  description: 'Lists detected components and available test categories.',
  requires: ({ snapshot }) => Boolean(snapshot.shelly),
  async run({ capabilities }) {
    const details = [];

    if (!capabilities.componentKeys.length) {
      return {
        status: 'warning',
        summary: 'No component keys were detected from status/config.',
        details: ['This can happen if authentication blocks RPC calls or if this is a Gen1 device.']
      };
    }

    for (const [type, ids] of Object.entries(capabilities.componentsByType)) {
      details.push(`${type}: ${ids.join(', ')}`);
    }

    const testable = [];
    if (capabilities.hasComponent('switch')) testable.push('relay/switch tests');
    if (capabilities.hasComponent('input')) testable.push('input tests');
    if (capabilities.hasComponent('light')) testable.push('light/dimmer tests');
    if (capabilities.powerReadings.length) testable.push('power meter tests');

    if (testable.length) details.push(`Available active test families: ${testable.join(', ')}.`);

    return {
      status: 'pass',
      summary: `${capabilities.componentKeys.length} components detected.`,
      details
    };
  }
};
