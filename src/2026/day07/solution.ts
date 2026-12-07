import { readInput, writeOutput } from "../../helpers/file-io.ts";

type Point = { x: number; y: number };
type Term = [Coordinate: string, multiplier: number];
type Equation = { terms: Map<string, number>; rightSide: Point };

function makeEquation(terms: Term[], rightSide: Point = { x: 0, y: 0 }): Equation {
  const combined = new Map<string, number>();
  for (const [name, multiplier] of terms) {
    const total = (combined.get(name) ?? 0) + multiplier;
    if (total === 0) combined.delete(name);
    else combined.set(name, total);
  }
  return { terms: combined, rightSide };
}

function parsePoint(xText: string | undefined, yText: string | undefined): Point {
  const x = Number(xText);
  const y = Number(yText);
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) {
    throw new Error(`Invalid coordinates: ${xText},${yText}`);
  }
  return { x, y };
}

function parseEquation(line: string): Equation {
  const absolute = line.match(/^([A-Z]+) is at ([+-]?\d+),([+-]?\d+)$/);
  if (absolute) {
    const [, name, xText, yText] = absolute;
    if (name !== undefined) {
      return makeEquation([[name, 1]], parsePoint(xText, yText));
    }
  }

  const relative = line.match(/^([A-Z]+) is ([+-]?\d+),([+-]?\d+) from ([A-Z]+)$/);
  if (relative) {
    const [, name, xText, yText, from] = relative;
    if (name !== undefined && from !== undefined) {
      return makeEquation([[name, 1], [from, -1]], parsePoint(xText, yText));
    }
  }

  const between = line.match(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/);
  if (between) {
    const [, name, first, second] = between;
    if (name !== undefined && first !== undefined && second !== undefined) {
      // 2 * middle - first - second = 0
      return makeEquation([[name, 2], [first, -1], [second, -1]]);
    }
  }

  throw new Error(`Invalid Coordinate instruction: ${line}`);
}

const input = readInput(import.meta.url);
const equations = input.trimEnd().split(/\r?\n/).map(parseEquation);
const coordinatesByName = new Map<string, Point>();
const epsilon = 1e-9;

function solveAvailableCoordinates(): boolean {
  let solved = false;
  for (const equation of equations) {
    for (const [name, multiplier] of equation.terms) {
      const position = coordinatesByName.get(name);
      if (!position) continue;
      equation.rightSide.x -= multiplier * position.x;
      equation.rightSide.y -= multiplier * position.y;
      equation.terms.delete(name);
    }
    if (equation.terms.size === 0 &&
        (Math.abs(equation.rightSide.x) > epsilon || Math.abs(equation.rightSide.y) > epsilon)) {
      throw new Error("Conflicting Coordinate instructions.");
    }
    const [term] = equation.terms;
    if (equation.terms.size !== 1 || !term) continue;
    const [name, multiplier] = term;
    const position = {
      x: equation.rightSide.x / multiplier,
      y: equation.rightSide.y / multiplier,
    };
    coordinatesByName.set(name, position);
    solved = true;
  }
  return solved;
}

function combineEquations(): void {
  const names = new Set(equations.flatMap(equation => [...equation.terms.keys()]));
  const used = new Set<Equation>();
  for (const name of names) {
    const source = equations.find(equation => !used.has(equation) && equation.terms.has(name));
    if (!source) continue;
    const sourceMultiplier = source.terms.get(name);
    if (sourceMultiplier === undefined) {
      throw new Error(`Missing multiplier for Coordinate: ${name}`);
    }
    used.add(source);
    for (const equation of equations) {
      const multiplier = equation.terms.get(name);
      if (equation === source || multiplier === undefined) continue;
      const factor = multiplier / sourceMultiplier;
      for (const [other, value] of source.terms) {
        const remaining = (equation.terms.get(other) ?? 0) - factor * value;
        if (Math.abs(remaining) < epsilon) equation.terms.delete(other);
        else equation.terms.set(other, remaining);
      }
      equation.rightSide.x -= factor * source.rightSide.x;
      equation.rightSide.y -= factor * source.rightSide.y;
    }
  }
}

while (true) {
  if (solveAvailableCoordinates()) continue;
  combineEquations();
  if (!solveAvailableCoordinates()) break;
}

function getCoordinates(name: string): Point {
  const position = coordinatesByName.get(name);
  if (!position) {
    throw new Error(`Cannot uniquely determine Coordinate: ${name}`);
  }
  return position;
}

const shovel = getCoordinates("SHOVEL");
const barrel = getCoordinates("X");
writeOutput(import.meta.url, JSON.stringify({ shovel, barrel }, null, 2) + "\n");
