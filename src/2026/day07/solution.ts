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

type Equation = Point & { terms: Map<string, number> };
const equations: Equation[] = [];
for (const location of locations) {
  const terms = new Map([[location.name, 1]]);
  let position: Point = { x: 0, y: 0 };
  const references: [string, number][] = [];
  switch (location.type) {
    case "absolute":
      position = location.position;
      break;
    case "relative":
      position = location.offset;
      references.push([location.from, -1]);
      break;
    case "between":
      references.push([location.first, -0.5], [location.second, -0.5]);
      break;
  }
  for (const [name, coefficient] of references) {
    terms.set(name, (terms.get(name) ?? 0) + coefficient);
  }
  for (const [name, coefficient] of terms) {
    if (coefficient === 0) terms.delete(name);
  }
  equations.push({ terms, ...position });
}

const coordinatesByName = new Map<string, Point>();
const epsilon = 1e-9;

// replace known locations with their coordinates
function substituteKnownLocations(): void {
  for (const equation of equations) {
    for (const [name, coefficient] of equation.terms) {
      const position = coordinatesByName.get(name);
      if (!position) continue;
      equation.x -= coefficient * position.x;
      equation.y -= coefficient * position.y;
      equation.terms.delete(name);
    }
  }
}

function solveSingleUnknown(): boolean {
  let solved = false;
  for (const equation of equations) {
    if (equation.terms.size === 0 &&
        (Math.abs(equation.x) > epsilon || Math.abs(equation.y) > epsilon)) {
      throw new Error("Conflicting location instructions.");
    }
    const [term] = equation.terms;
    if (equation.terms.size !== 1 || !term) continue;
    const [name, coefficient] = term;
    const position = { x: equation.x / coefficient, y: equation.y / coefficient };
    const previous = coordinatesByName.get(name);
    if (previous) {
      if (Math.abs(previous.x - position.x) > epsilon ||
          Math.abs(previous.y - position.y) > epsilon) {
        throw new Error(`Conflicting coordinates for location: ${name}`);
      }
    } else {
      coordinatesByName.set(name, position);
      solved = true;
    }
  }
  return solved;
}


function combineEquations(): void {
  const names = new Set(equations.flatMap(equation => [...equation.terms.keys()]));
  const used = new Set<Equation>();
  for (const name of names) {
    const source = equations.find(equation => !used.has(equation) && equation.terms.has(name));
    if (!source) continue;
    const sourceCoefficient = source.terms.get(name);
    if (sourceCoefficient === undefined) {
      throw new Error(`Missing coefficient for location: ${name}`);
    }
    used.add(source);
    for (const equation of equations) {
      const coefficient = equation.terms.get(name);
      if (equation === source || coefficient === undefined) continue;
      const factor = coefficient / sourceCoefficient;
      for (const [other, value] of source.terms) {
        const remaining = (equation.terms.get(other) ?? 0) - factor * value;
        if (Math.abs(remaining) < epsilon) equation.terms.delete(other);
        else equation.terms.set(other, remaining);
      }
      equation.x -= factor * source.x;
      equation.y -= factor * source.y;
    }
  }
}

while (true) {
  substituteKnownLocations();
  if (solveSingleUnknown()) continue;
  combineEquations();
  if (!solveSingleUnknown()) break;
}

function calculateLocation(name: string): Point {
  const position = coordinatesByName.get(name);
  if (!position) {
    throw new Error(`Cannot uniquely determine location: ${name}`);
  }
  return position;
}

const shovel = calculateLocation("SHOVEL");
const barrel = calculateLocation("X");
writeOutput(import.meta.url, JSON.stringify({ shovel, barrel }, null, 2) + "\n");
