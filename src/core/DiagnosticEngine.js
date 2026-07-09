const { ShellyClient, ShellyHttpError } = require('./ShellyClient');
const { detectCapabilities } = require('./CapabilityDetector');
const { DiagnosticRegistry } = require('./DiagnosticRegistry');
const { buildHumanReport, buildJsonReport } = require('./ReportBuilder');
const allModules = require('../modules');
const { toPlainData } = require('./Serialization');

function simplifyError(error) {
  if (error instanceof ShellyHttpError) {
    return {
      message: error.message,
      statusCode: error.response?.statusCode,
      body: error.response?.body || error.response?.bodyText || null
    };
  }
  return {
    message: error?.message || String(error)
  };
}

function unwrap(response) {
  if (!response) return null;
  const body = response.body;
  if (body && body.result && Object.keys(body).length <= 3) return body.result;
  return body;
}

function publicSnapshot(snapshot) {
  const plain = toPlainData(snapshot);
  if (plain && plain.capabilities) plain.capabilities = toPlainData(plain.capabilities);
  return plain;
}

class DiagnosticEngine {
  constructor() {
    this.registry = new DiagnosticRegistry();
    this.registry.registerMany(allModules);
  }

  async collectSnapshot({ targetIp = '192.168.33.1', timeoutMs = 5000 } = {}) {
    const client = new ShellyClient({ host: targetIp, timeoutMs });
    const snapshot = {
      targetIp,
      collectedAt: new Date().toISOString(),
      shelly: null,
      deviceInfo: null,
      status: null,
      config: null,
      methods: null,
      rawResponses: {},
      errors: []
    };

    async function capture(step, request) {
      try {
        const response = await request();
        snapshot.rawResponses[step] = {
          statusCode: response.statusCode,
          durationMs: response.durationMs,
          body: response.body
        };
        return unwrap(response);
      } catch (error) {
        snapshot.errors.push({ step, ...simplifyError(error) });
        return null;
      }
    }

    snapshot.shelly = await capture('/shelly', () => client.get('/shelly'));

    const gen = Number(snapshot.shelly?.gen || 0);
    if (gen >= 2) {
      snapshot.deviceInfo = await capture('Shelly.GetDeviceInfo', () => client.rpc('Shelly.GetDeviceInfo'));
      snapshot.status = await capture('Shelly.GetStatus', () => client.rpc('Shelly.GetStatus'));
      snapshot.config = await capture('Shelly.GetConfig', () => client.rpc('Shelly.GetConfig'));
      snapshot.methods = await capture('Shelly.ListMethods', () => client.rpc('Shelly.ListMethods'));
    } else if (snapshot.shelly) {
      // Basic Gen1 fallback. This app is primarily Gen2+, but this keeps the UI useful.
      snapshot.status = await capture('/status', () => client.get('/status'));
      snapshot.config = await capture('/settings', () => client.get('/settings'));
    }

    snapshot.capabilities = detectCapabilities(snapshot);

    return {
      client,
      snapshot,
      capabilities: snapshot.capabilities
    };
  }

  async detectDevice(options = {}) {
    const context = await this.collectSnapshot(options);
    return this.publicContext(context);
  }

  getAvailableModules(context, category) {
    return this.registry.byCategory(category).filter((moduleDefinition) => {
      try {
        return moduleDefinition.requires ? moduleDefinition.requires(context) : true;
      } catch (_error) {
        return false;
      }
    });
  }

  async runSafeDiagnostics(options = {}) {
    const context = await this.collectSnapshot(options);
    const modules = this.getAvailableModules(context, 'safe');
    const results = [];

    for (const moduleDefinition of modules) {
      try {
        const result = await moduleDefinition.run(context, options);
        results.push({ id: moduleDefinition.id, title: moduleDefinition.title, ...result });
      } catch (error) {
        results.push({
          id: moduleDefinition.id,
          title: moduleDefinition.title,
          status: 'fail',
          summary: 'Module crashed while running.',
          details: [error?.message || String(error)]
        });
      }
    }

    const reportData = {
      targetIp: options.targetIp,
      snapshot: publicSnapshot(context.snapshot),
      safeResults: toPlainData(results),
      activeResults: []
    };

    return {
      ...this.publicContext(context),
      safeResults: results,
      reportText: buildHumanReport(reportData),
      reportJson: buildJsonReport(reportData)
    };
  }

  async listActiveTests(options = {}) {
    const context = await this.collectSnapshot(options);
    const modules = this.getAvailableModules(context, 'active');

    return {
      ...this.publicContext(context),
      activeTests: modules.map((moduleDefinition) => ({
        id: moduleDefinition.id,
        title: moduleDefinition.title,
        description: moduleDefinition.description,
        warning: moduleDefinition.warning,
        optionsSchema: moduleDefinition.optionsSchema || {}
      }))
    };
  }

  async runActiveTest({ testId, options = {}, targetIp = '192.168.33.1', timeoutMs = 5000 } = {}) {
    const context = await this.collectSnapshot({ targetIp, timeoutMs });
    const moduleDefinition = this.registry.get(testId);

    if (!moduleDefinition) {
      throw new Error(`Unknown active test: ${testId}`);
    }
    if (moduleDefinition.category !== 'active') {
      throw new Error(`Module is not an active test: ${testId}`);
    }
    if (moduleDefinition.requires && !moduleDefinition.requires(context)) {
      return {
        ...this.publicContext(context),
        activeResult: {
          id: moduleDefinition.id,
          title: moduleDefinition.title,
          status: 'not_applicable',
          summary: 'This test does not apply to the detected device.',
          details: []
        }
      };
    }

    const result = await moduleDefinition.run(context, options);
    return {
      ...this.publicContext(context),
      activeResult: { id: moduleDefinition.id, title: moduleDefinition.title, ...result }
    };
  }

  publicContext(context) {
    return {
      snapshot: publicSnapshot(context.snapshot),
      capabilities: toPlainData(context.capabilities)
    };
  }
}

module.exports = {
  DiagnosticEngine
};
