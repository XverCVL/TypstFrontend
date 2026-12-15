/** Options of a request: `error` is the message used when the server gives none (" (HTTP 500)" is appended). */
interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  error: string;
}

/** Sends a request (same-origin, so the session cookie goes along) and returns the response text. */
export async function request(url: string, { method = 'GET', body, error }: RequestOptions): Promise<string> {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  if (response.ok) return text;

  const fallback = `${error} (HTTP ${response.status})`;
  try {
    const message = text ? JSON.parse(text).message : undefined;
    throw new Error(typeof message === 'string' ? message : fallback);
  } catch (err) {
    if (err instanceof SyntaxError) throw new Error(text ? `HTTP ${response.status}: ${text}` : fallback); // body is not JSON
    throw err;
  }
}

/** Same as `request`, but parses the response as JSON (an empty or non-JSON success body gives `{}`). */
export async function requestJson(url: string, options: RequestOptions): Promise<unknown> {
  const text = await request(url, options);
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}
