import { readFileSync, writeFileSync } from "node:fs";

const input = readFileSync(new URL("./input.txt", import.meta.url), "utf8");

// Find the light in the middle of a tangled square grid of lights.
// From given example:
// 4--9--2      4, 2, 3, 7  = corners   (2 wires each)
// |  |  |      9, 1, 5, 8  = edges     (3 wires each)
// 1--6--5      6           = inner     (4 wires)
// |  |  | 
// 3--8--7
// 
// Solution:
// for each iteration, remove the outer layer, and remove it's references
// From above, every light with 2 or 3 wires is on the outer layer.
// Remaining last layer will contain the middle light only.

// Read input: start
const connections = new Map<number, Set<number>>();

for (const line of input.trim().split(/\r?\n/)) {
  const [lightText, wiresText] = line.split("-");
  if (!lightText || wiresText === undefined) {
    throw new Error(`Invalid input line: ${line}`);
  }

  const light = Number(lightText);
  if (!Number.isSafeInteger(light)) {
    throw new Error(`Invalid input line: ${line}`);
  }
  if (!connections.has(light)) {
    connections.set(light, new Set<number>());
  }
  for (const neighbor of wiresText === "" ? [] : wiresText.split(",").map(Number)) {
    if (!Number.isSafeInteger(neighbor) || light === neighbor) {
      throw new Error(`Invalid input line: ${line}`);
    }
    for (const [from, to] of [[light, neighbor], [neighbor, light]] as const) {
      let neighbors = connections.get(from);
      if (!neighbors) {
        neighbors = new Set<number>();
        connections.set(from, neighbors);
      }
      neighbors.add(to);
    }
  }
}
// Read input: end

// Remove outer layer: start
const outerLayer = new Set(
  [...connections]
    .filter(([, neighbors]) => neighbors.size === 2 || neighbors.size === 3)
    .map(([light]) => light),
);

for (const light of outerLayer) {
  connections.delete(light);
}
for (const neighbors of connections.values()) {
  for (const neighbor of neighbors) {
    if (outerLayer.has(neighbor)) {
      neighbors.delete(neighbor);
    }
  }
}
// Remove outer layer: end

// write to output.txt for review
writeFileSync(
  new URL("./output.txt", import.meta.url),
  [...connections]
    .map(([light, neighbors]) => `${light}-${[...neighbors].join(",")}\n`)
    .join(""),
  "utf8",
);