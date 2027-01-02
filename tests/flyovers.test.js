import test from 'node:test'
import assert from 'node:assert/strict'
import { junction, span, spur, mainLevel, sideLevel, bend, piers, carriageways } from '../dist/interchange.js'
import { atParv, west, east, parvPiers, parvTop } from '../dist/parv.js'
import { blocked, groundHeight, height } from '../dist/island.js'
import { move } from '../dist/physics.js'

test('The former ramp ends are now raised road with additional support spans', () => {
  assert.equal(2 * span, 156)
  assert.equal(spur, 67)
  assert.equal(east - west, 58)
  assert.equal(carriageways[0][0][0][0], -span)
  assert.equal(carriageways[0].at(-1)[0][0], span)
  for (const branch of carriageways.slice(1)) assert.equal(branch.at(-1)[0][2], spur)
  assert(sideLevel(55) > 1)
  for (const k of [-1, 1]) {
    assert(mainLevel(62 * k) > 2)
    assert(parvTop(22 * k) > parvTop(east) + 0.5)
    assert(piers.some(([x]) => x * k > 50))
    assert(parvPiers.some((l) => l * k > 12))
  }
})

function cross(start, end, point) {
  const step = Math.sign(end - start)
  const { x, z } = point(start)
  const p = { x, z, y: groundHeight(x, z), vx: 0, vy: 0, vz: 0 }
  let clearance = 0
  for (let i = start + step; i !== end + step; i += step) {
    const goal = point(i)
    for (let tick = 0; ; tick++) {
      const dx = goal.x - p.x,
        dz = goal.z - p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.26) break
      assert(tick < 20, 'Stuck at ' + [p.x, p.z] + ' heading towards ' + i)
      move(p, (6 * dx) / d, (6 * dz) / d, 1 / 20)
      assert(Math.abs(p.stepY) < 0.2, 'Sudden step at ' + [p.x, p.z])
      assert(Math.abs(height(p.x, p.z) - p.y) < 0.15, 'Lost the upper deck at ' + [p.x, p.z])
      clearance = Math.max(clearance, p.y - groundHeight(p.x, p.z))
    }
  }
  assert(clearance > 4)
  assert(Math.abs(p.y - groundHeight(p.x, p.z)) < 0.05)
}

test('Both lanes allow a continuous run from ground to ground in each direction', () => {
  for (const dir of [-1, 1]) {
    cross(-dir * (span + 2), dir * (span + 2), (u) => ({
      x: junction.x + u,
      z: junction.z + bend(u) - dir * 2.7,
    }))
    cross(dir > 0 ? west - 2 : east + 2, dir > 0 ? east + 2 : west - 2, (l) => atParv(l, -dir * 1.65))
  }
})

test('Piers leave both sides of the lower street open under the high sections', () => {
  for (const k of [-1, 1]) {
    for (let u = -52; u <= 52; u += 0.25) {
      const x = junction.x + u,
        z = junction.z + bend(u) + k * 2.5
      assert(!blocked(x, z, 0.38, junction.y), 'Marthandam at ' + u)
      assert.equal(height(x, z, junction.y), junction.y)
    }
    for (let l = parvPiers[0]; l <= parvPiers.at(-1); l += 0.25) {
      const { x, z } = atParv(l, k * 1.75)
      const y = groundHeight(x, z)
      assert(!blocked(x, z, 0.38, y), 'Parvathipuram at ' + l)
      assert.equal(height(x, z, y), y)
    }
  }
})
