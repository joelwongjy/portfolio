declare const __FILES__: Record<string, string>;

export const nameOf = (path: string) => __FILES__[path]?.replace("*", "");
export const file = (path: string) => { const name = nameOf(path); return name ? `${path}?v=${name}` : path; };
export const small = (path: string) => (__FILES__[path]?.startsWith("*") ? `small/${nameOf(path)}.webp` : null);
