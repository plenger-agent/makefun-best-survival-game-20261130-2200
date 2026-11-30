// A tiny seeded random source, so a world and a screenshot scene are the
// same every time they are built from the same seed. The live game seeds
// from the clock; the screenshot scenes seed from fixed numbers.

/** mulberry32: a small, fast seeded PRNG. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll an integer in [min, max] from `rand`. */
export function rollInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Roll a float in [min, max) from `rand`. */
export function rollFloat(rand, min, max) {
  return min + rand() * (max - min);
}

/** Pick one element of `items` from `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

/** Fisher-Yates shuffle, in place, from `rand`. */
export function shuffle(rand, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
