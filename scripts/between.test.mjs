import assert from "node:assert/strict";

import { load } from "./site-modules.mjs";

const { leap, lying } = await load("matter/between");

const at = (from, to, mix) => ({ from, to, mix });

// The same place can be described by two neighbouring pairs of forms.
assert.equal(leap(at(1, 2, 1), at(2, 3, 0)), 0);
assert.equal(leap(at(2, 3, 0), at(1, 2, 1)), 0);
assert.equal(leap(at(1, 2, 1), at(9, 2, 1)), 0);
assert.equal(leap(at(1, 2, 0), at(1, 5, 0)), 0);
// A normal scroll across a boundary is a small step.
assert.ok(leap(at(1, 2, 0.95), at(2, 3, 0.05)) < 0.11);
// Leaving a rebuild half way, or landing on another form, is a jump.
assert.ok(leap(at(1, 2, 0.4), at(2, 3, 0)) > 0.25);
assert.ok(leap(at(1, 2, 0), at(5, 6, 0)) > 1);
assert.ok(leap(at(1, 2, 0), at(1, 2, 1)) === 1);

// Everything lies still at both ends, and nothing does in the middle.
for (const building of [false, true]) assert.equal(lying({ mix: 1, building }), 1);
assert.equal(lying({ mix: 0, building: false }), 1);
assert.equal(lying({ mix: 0.5, building: false }), 0);
console.log("between: ok");
