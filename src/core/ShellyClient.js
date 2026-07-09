const http = require('http');
const { URLSearchParams } = require('url');

class ShellyHttpError extends Error {
  constructor(message, response) {
    super(message);
    this.name = 'ShellyHttpError';
    this.response = response;
  }
}

class ShellyClient {
  constructor({ host = '192.168.33.1', timeoutMs = 5000 } = {}) {
    this.host = host;
    this.timeoutMs = timeoutMs;
  }

  setHost(host) {
    this.host = host || '192.168.33.1';
  }

  async get(path) {
    return this.request({ method: 'GET', path });
  }

  async post(path, body = {}) {
    return this.request({ method: 'POST', path, body });
  }

  async rpc(method, params = {}) {
    const encodedMethod = encodeURIComponent(method);

    try {
      // Shelly Gen2+ supports RPC over HTTP at /rpc/<Method>.
      // POST with a JSON body is convenient for params like { id: 0, on: true }.
      return await this.post(`/rpc/${encodedMethod}`, params || {});
    } catch (error) {
      // Some firmwares/examples also work cleanly with GET query parameters.
      // Fallback keeps the client tolerant without adding dependencies.
      if (error instanceof ShellyHttpError && [404, 405, 415].includes(error.response.statusCode)) {
        const query = new URLSearchParams(params || {}).toString();
        const suffix = query ? `?${query}` : '';
        return this.get(`/rpc/${encodedMethod}${suffix}`);
      }
      throw error;
    }
  }

  async request({ method, path, body }) {
    const startedAt = Date.now();
    const payload = body === undefined ? undefined : JSON.stringify(body);

    const options = {
      hostname: this.host,
      port: 80,
      method,
      path,
      timeout: this.timeoutMs,
      headers: {
        Accept: 'application/json'
      }
    };

    if (payload !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.headers['Content-Length'] = Buffer.byteLength(payload);
    }

    return new Promise((resolve, reject) => {
      const req = http.request(options, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const response = {
            statusCode: res.statusCode,
            headers: res.headers,
            bodyText: text,
            durationMs: Date.now() - startedAt
          };

          let json = null;
          if (text.trim()) {
            try {
              json = JSON.parse(text);
            } catch (parseError) {
              response.parseError = parseError.message;
            }
          }

          response.body = json;

          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(response);
            return;
          }

          const message = `HTTP ${res.statusCode} from ${this.host}${path}`;
          reject(new ShellyHttpError(message, response));
        });
      });

      req.on('timeout', () => {
        req.destroy(new Error(`Timeout after ${this.timeoutMs} ms connecting to ${this.host}${path}`));
      });

      req.on('error', reject);

      if (payload !== undefined) req.write(payload);
      req.end();
    });
  }
}

module.exports = {
  ShellyClient,
  ShellyHttpError
};
