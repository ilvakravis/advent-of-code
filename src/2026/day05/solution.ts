import { readFileSync } from "node:fs";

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
// From above, every light with fewer than 4 wires is on the outer layer.
// Remaining last layer will contain the middle light only.