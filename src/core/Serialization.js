function toPlainData(value, seen = new WeakSet()) {
  if (value === null || value === undefined) return value;

  const type = typeof value;
  if (type === 'string' || type === 'number' || type === 'boolean') return value;
  if (type === 'bigint') return value.toString();
  if (type === 'function' || type === 'symbol') return undefined;

  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack
    };
  }

  if (Buffer.isBuffer(value)) return value.toString('utf8');

  if (Array.isArray(value)) {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);
    return value.map((item) => toPlainData(item, seen)).filter((item) => item !== undefined);
  }

  if (type === 'object') {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);

    const plain = {};
    for (const [key, item] of Object.entries(value)) {
      const plainItem = toPlainData(item, seen);
      if (plainItem !== undefined) plain[key] = plainItem;
    }
    return plain;
  }

  return String(value);
}

module.exports = {
  toPlainData
};
