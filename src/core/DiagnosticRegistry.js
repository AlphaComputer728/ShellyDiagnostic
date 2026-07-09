class DiagnosticRegistry {
  constructor() {
    this.modules = new Map();
  }

  register(moduleDefinition) {
    if (!moduleDefinition || !moduleDefinition.id) {
      throw new Error('Diagnostic module must define an id.');
    }
    if (this.modules.has(moduleDefinition.id)) {
      throw new Error(`Duplicate diagnostic module id: ${moduleDefinition.id}`);
    }
    this.modules.set(moduleDefinition.id, moduleDefinition);
  }

  registerMany(moduleDefinitions) {
    for (const moduleDefinition of moduleDefinitions) this.register(moduleDefinition);
  }

  all() {
    return [...this.modules.values()];
  }

  byCategory(category) {
    return this.all().filter((moduleDefinition) => moduleDefinition.category === category);
  }

  get(id) {
    return this.modules.get(id);
  }
}

module.exports = {
  DiagnosticRegistry
};
