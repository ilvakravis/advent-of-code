import { readInput } from "../../helpers/file-io.ts";

type Point = { x: number; y: number };

const input = readInput(import.meta.url);

for (const line of input.trimEnd().split(/\r?\n/)) {
  console.log(line);
}
