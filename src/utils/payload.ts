export type JsonObject = Record<string, unknown>;

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null;

/** Finds an array of objects in a payload that may be wrapped under various keys or under `data`. */
export const extractArray = (payload: unknown, keys: string[]): JsonObject[] => {
  if (Array.isArray(payload)) return payload.filter(isObject);
  if (isObject(payload)) {
    for (const key of keys) {
      const candidate = payload[key];
      if (Array.isArray(candidate)) return candidate.filter(isObject);
    }
    if (isObject(payload.data)) return extractArray(payload.data, keys);
  }
  return [];
};
