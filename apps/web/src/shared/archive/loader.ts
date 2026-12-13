import { ApiError, NotFoundError } from "@/shared/lib/api-errors";

const PUBLIC_PATH = "/archive-data/";
const cache = new Map<string, Promise<unknown>>();

export function loadArchiveJson<T>(path: string): Promise<T> {
  let pending = cache.get(path);
  if (pending === undefined) {
    pending = read(path);
    cache.set(path, pending);
    pending.catch(() => cache.delete(path));
  }
  return pending as Promise<T>;
}

async function read(path: string): Promise<unknown> {
  if (typeof window === "undefined") {
    const { readFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    try {
      const file = join(process.cwd(), "public", "archive-data", path);
      return JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        throw new NotFoundError();
      }
      throw error;
    }
  }

  const res = await fetch(PUBLIC_PATH + path);
  if (res.status === 404) throw new NotFoundError();
  if (!res.ok) throw new ApiError(`Falha ao buscar ${path}`, res.status);
  return res.json();
}
