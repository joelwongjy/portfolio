declare const __FILES__: Record<string, string>;

export const nameOf = (path: string) => __FILES__[path]?.replace("*", "");
export const file = (path: string) => { const name = nameOf(path); return name ? `${path}?v=${name}` : path; };
export const small = (path: string) => (__FILES__[path]?.startsWith("*") ? `small/${nameOf(path)}.webp` : null);
export const root: { base?: string } = {};
export const pull = async (path: string, o: RequestInit = {}) => {
  const url = root.base ? new URL(file(path), root.base).href : file(path), again = (cache: RequestCache) => fetch(url, { ...o, cache });
  try {
    const r = await fetch(url, o);
    return r.ok ? r : again("reload");
  } catch {
    return again("reload");
  }
};

type Mender = { mend?: () => boolean };
export const recover = async () => (window as Mender).mend?.() ?? false;
