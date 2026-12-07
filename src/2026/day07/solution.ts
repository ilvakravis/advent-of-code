import { readInput, writeOutput } from "../../helpers/file-io.ts";

type Point = { x: number; y: number };
type Location = { name: string } & (
  | { type: "absolute"; position: Point }
  | { type: "relative"; offset: Point; from: string }
  | { type: "between"; first: string; second: string }
);

function parseLocation(line: string): Location {
  const absolute = line.match(/^([A-Z]+) is at ([+-]?\d+),([+-]?\d+)$/);
  if (absolute) {
    const [, name, xText, yText] = absolute;
    const x = Number(xText);
    const y = Number(yText);
    if (name !== undefined && Number.isSafeInteger(x) && Number.isSafeInteger(y)) {
      return { name, type: "absolute", position: { x, y } };
    }
  }

  const relative = line.match(/^([A-Z]+) is ([+-]?\d+),([+-]?\d+) from ([A-Z]+)$/);
  if (relative) {
    const [, name, xText, yText, from] = relative;
    const x = Number(xText);
    const y = Number(yText);
    if (name !== undefined && from !== undefined &&
        Number.isSafeInteger(x) && Number.isSafeInteger(y)) {
      return { name, type: "relative", offset: { x, y }, from };
    }
  }

  const between = line.match(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
  if (between) {
    const [, name, first, second] = between;
    if (name !== undefined && first !== undefined && second !== undefined) {
      return { name, type: "between", first, second };
    }
  }

  throw new Error(`Invalid location instruction: ${line}`);
}

const input = readInput(import.meta.url);
const locations = input.trimEnd().split(/\r?\n/).map(parseLocation);

const locationsByName = new Map<string, Location>();
for (const location of locations) {
  // Keep the first definition without changing the provided input.
  if (!locationsByName.has(location.name)) {
    locationsByName.set(location.name, location);
  }
}
const coordinatesByName = new Map<string, Point>();
const visiting = new Set<string>();

function calculateLocation(name: string): Point {
  const cached = coordinatesByName.get(name);
  if (cached) return cached;

  const location = locationsByName.get(name);
  if (!location) {
    throw new Error(`Unknown location: ${name}`);
  }
  if (visiting.has(name)) {
    throw new Error(`Circular location dependency: ${name}`);
  }
  visiting.add(name);

  let position: Point;
  switch (location.type) {
    case "absolute":
      position = location.position;
      break;
    case "relative": {
      const from = calculateLocation(location.from);
      position = { x: from.x + location.offset.x, y: from.y + location.offset.y };
      break;
    }
    case "between": {
      const first = calculateLocation(location.first);
      const second = calculateLocation(location.second);
      position = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
      break;
    }
  }

  visiting.delete(name);
  coordinatesByName.set(name, position);
  return position;
}

const shovel = calculateLocation("SHOVEL");
writeOutput(import.meta.url, JSON.stringify({ shovel }, null, 2) + "\n");
