export function yeniId(onEk = ''): string {
  const rastgele =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${onEk}${Date.now().toString(36)}${rastgele}`;
}
