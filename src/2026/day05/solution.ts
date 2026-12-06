import { readInput, writeOutput } from "../../helpers/file-io.ts";

type Point = { x: number; y: number };

// Part 2 specifies light positions to orient the grid,
// as well as the target light that needs to be located.
const anchors = {
  first: { light: 1, x: 47, y: 30 },
  second: { light: 2, x: 29, y: 59 },
  third: { light: 3, x: 56, y: 35 },
};
const { first, second, third } = anchors;
const targetLight = 2026;

// build the undirected light graph
function parseConnections(input: string): Map<number, Set<number>> {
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

  return connections;
}

const connections = parseConnections(readInput(import.meta.url));

// find shortest wire distances
function distancesFrom(start: number): Map<number, number> {
  const distances = new Map([[start, 0]]);
  const queue = [start];
  for (const light of queue) {
    const neighbors = connections.get(light);
    const distance = distances.get(light);
    if (!neighbors || distance === undefined) {
      throw new Error(`Missing connections for light ${light}.`);
    }
    for (const neighbor of neighbors) {
      if (!distances.has(neighbor)) {
        distances.set(neighbor, distance + 1);
        queue.push(neighbor);
      }
    }
  }
  if (distances.size !== connections.size) {
    throw new Error("The grid must be connected.");
  }
  return distances;
}

const side = Math.sqrt(connections.size);
const corners = [...connections]
  .filter(([, neighbors]) => neighbors.size === 2)
  .map(([light]) => light);
const origin = corners[0];
if (!Number.isInteger(side) || side < 2 || corners.length !== 4 || origin === undefined) {
  throw new Error("The lights must form a square grid.");
}

const originDistances = distancesFrom(origin);
const adjacentCorner = corners.find((light) => originDistances.get(light) === side - 1);
if (adjacentCorner === undefined) {
  throw new Error("Cannot find an adjacent corner.");
}
const adjacentDistances = distancesFrom(adjacentCorner);

// calc a light's unoriented grid coordinates
function positionOf(light: number): Point {
  const distance = originDistances.get(light);
  const adjacentDistance = adjacentDistances.get(light);
  if (distance === undefined || adjacentDistance === undefined) {
    throw new Error(`Missing light ${light}.`);
  }
  // distance = x + y; adjacentDistance = side - 1 - x + y.
  const x = (distance - adjacentDistance + side - 1) / 2;
  const y = distance - x;
  if (!Number.isInteger(x) || !Number.isInteger(y) ||
      x < 0 || x >= side || y < 0 || y >= side) {
    throw new Error("The connections do not form a square grid.");
  }
  return { x, y };
}

const center = (side - 1) / 2;
const middleLights = [...connections.keys()].filter((light) => {
  const { x, y } = positionOf(light);
  return x === center && y === center;
});
const [middleLight] = middleLights;
if (middleLights.length !== 1 || middleLight === undefined) {
  throw new Error("Expected exactly one middle light.");
}

const requiredDx = second.x - first.x;
const requiredDy = second.y - first.y;
const firstPosition = positionOf(first.light);
const secondPosition = positionOf(second.light);
const dx = secondPosition.x - firstPosition.x;
const dy = secondPosition.y - firstPosition.y;

const swapAxes = Math.abs(dx) === Math.abs(requiredDy);
const xSign = requiredDx / (swapAxes ? dy : dx);
const ySign = requiredDy / (swapAxes ? dx : dy);
if (Math.abs(xSign) !== 1 || Math.abs(ySign) !== 1) {
  throw new Error("The anchor coordinates do not match a grid orientation.");
}

// align light's coordinates with their anchors
function orient(light: number): Point {
  const position = positionOf(light);
  const dx = position.x - firstPosition.x;
  const dy = position.y - firstPosition.y;
  return {
    x: first.x + xSign * (swapAxes ? dy : dx),
    y: first.y + ySign * (swapAxes ? dx : dy),
  };
}

const thirdPosition = orient(third.light);
if (thirdPosition.x !== third.x || thirdPosition.y !== third.y) {
  throw new Error("The third anchor does not match the grid orientation.");
}
const lookupCoordinates = orient(targetLight);

writeOutput(import.meta.url, JSON.stringify({ middleLight, lookupCoordinates }, null, 2) + "\n");