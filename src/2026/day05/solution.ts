import { readInput, writeOutput } from "../../helpers/file-io.ts";

const input = readInput(import.meta.url);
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
let layer = [...connections]
  .filter(([, neighbors]) => neighbors.size < 4)
  .map(([light]) => light);
const visited = new Set(layer);
let lastLayer = layer;

while (layer.length > 0) {
  lastLayer = layer;
  const nextLayer: number[] = [];
  for (const light of layer) {
    const neighbors = connections.get(light);
    if (!neighbors) {
      throw new Error(`Missing connections for light ${light}.`);
    }
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        nextLayer.push(neighbor);
      }
    }
  }
  layer = nextLayer;
}

const [middleLight] = lastLayer;
if (visited.size !== connections.size || lastLayer.length !== 1 || middleLight === undefined) {
  throw new Error("Expected exactly one middle light in the final layer.");
}

// write results to output.json
writeOutput(
  import.meta.url,
  JSON.stringify({ middleLight }, null, 2) + "\n",
);