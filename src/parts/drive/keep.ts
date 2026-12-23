export const recall = <V>(key: string, fallback: V): V => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as V | null) ?? fallback;
  } catch {
    return fallback;
  }
};
export const keep = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
};
