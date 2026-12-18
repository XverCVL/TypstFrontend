interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE' | 'PUT' | 'PATCH';
  body?: unknown;
  error: string;
}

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

export async function requestJson(url: string, options: RequestOptions): Promise<unknown> {
  const text = await request(url, options);
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}


export async function requestBlob(url: string, { method = 'GET', body, error }: RequestOptions): Promise<Blob>{
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.ok) return response.blob();

  const text = await response.text();
  const fallback = `${error} (HTTP ${response.status})`;
  try {
    const message = text ? JSON.parse(text).message : undefined;
    throw new Error(typeof message === 'string' ? message : fallback);
  } catch (err) {
    if (err instanceof SyntaxError) throw new Error(text ? `HTTP ${response.status}: ${text}` : fallback); // body is not JSON
    throw err;
  }
}

export async function requestSendFile(url: string, { method = 'POST', body, error }: { method?: 'POST' | 'PUT'; body: FormData; error: string }): Promise<string> {
  // Pas de Content-Type : le navigateur ajoute lui-même le multipart/form-data avec son boundary
  const response = await fetch(url, { method, body });
  const text = await response.text();
  if (response.ok) return text;

  const fallback = `${error} (HTTP ${response.status})`;
  try {
    const message = text ? JSON.parse(text).message : undefined;
    throw new Error(typeof message === 'string' ? message : fallback);
  } catch (err) {
    if (err instanceof SyntaxError) throw new Error(text ? `HTTP ${response.status}: ${text}` : fallback);
    throw err;
  }
}