import type { JsonObject } from '@/utils/payload';

export interface Tag {
  id: number;
  name: string;
}

export const toTag = (item: JsonObject): Tag => ({
  id: Number(item.id),
  name: typeof item.tag_name === 'string' ? item.tag_name : String(item.tag_name ?? ''),
});