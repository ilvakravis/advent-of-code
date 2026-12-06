import { readFileSync, writeFileSync } from "node:fs";

export function readInput(location: string, fileName = "input.txt"): string {
  return readFileSync(new URL(fileName, location), "utf8");
}

export function writeOutput(location: string, content: string, fileName = "output.json"): void {
  writeFileSync(new URL(fileName, location), content, "utf8");
}
