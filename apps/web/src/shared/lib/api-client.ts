import { resolveArchiveGet, resolveArchivePost } from "@/shared/archive";

export { ApiError, EmptyQueryError, NotFoundError } from "./api-errors";

// The archived site has no API: every request is answered from the static
// snapshot under public/archive-data.
export async function apiGet<T>(path: string, _init?: RequestInit): Promise<T> {
  return (await resolveArchiveGet(path)) as T;
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return (await resolveArchivePost(path, body)) as T;
}
