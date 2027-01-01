export class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

/** Wraps { GET, POST } handlers. The browser only ever sees an error code, never internals. */
export function route(methods) {
  return async (req, res) => {
    try {
      const handler = methods[req.method];
      if (!handler) throw new ApiError(405, 'method_not_allowed');
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      sendJson(res, 200, await handler(body, res, req));
    } catch (err) {
      if (err instanceof ApiError) return sendJson(res, err.status, { error: err.code });
      console.error(req.url, err);
      // Firestore errors have a number, e.g. 7 = no permission, 16 = key refused.
      sendJson(res, 500, { error: Number.isInteger(err.code) ? `database_${err.code}` : 'server_error' });
    }
  };
}

export const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
