import { readFileSync, writeFileSync } from "node:fs";

const input = readFileSync(new URL("./input.txt", import.meta.url), "utf8");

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


// remove the outer layer, and remove it's references.
// every light with 2 or 3 wires is on the outer layer.
function removeOuterLayer(): void {
  const outerLayer = [...connections].filter(
    ([, neighbors]) => neighbors.size === 2 || neighbors.size === 3,
  );

  if (outerLayer.length === 0) {
    return;
  }

  for (const [light, neighbors] of outerLayer) {
    for (const neighbor of neighbors) {
      connections.get(neighbor)?.delete(light);
    }
    connections.delete(light);
  }

  removeOuterLayer();
}

removeOuterLayer();

const [middleLight] = connections.keys();
if (connections.size !== 1 || middleLight === undefined) {
  throw new Error("Expected exactly one middle light after removing the outer layers.");
}

// write results to output.json
writeFileSync(
  new URL("./output.json", import.meta.url),
  JSON.stringify({ middleLight }, null, 2) + "\n",
  "utf8",
);