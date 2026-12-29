export function createRandom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  const pickIndex = (weights: number[]) => {
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let point = next() * total;
    const index = weights.findIndex((weight) => (point -= weight) < 0);
    return Math.max(index, 0);
  };
  return { next, pickIndex, between: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)) };
}

export type Random = ReturnType<typeof createRandom>;
