// Stance values are continuous during a transition. Both the server and the
// renderer sample the same body dimensions, including between key poses.
export const crouching = (p) => Math.min(p.low || 0, 1)
export const crawling = (p) => Math.max(0, (p.low || 0) - 1)
export const eyeHeight = (p) => 1.51 - 0.42 * crouching(p) - 0.712 * crawling(p)
export const bodyHeight = (p) => 1.87 - 0.464 * crouching(p) - 0.865 * crawling(p)
export const centerHeight = (p) => 1.16 - 0.35 * crouching(p) - 0.524 * crawling(p)
export const muzzleHeight = (p) => 1.46 - 0.428 * crouching(p) - 0.681 * crawling(p)
export function stepStance(actor, dt) {
  const delta = actor.stance - actor.low
  // Going to ground uses both a crouch and a kneeling phase.
  const rate = actor.low > 1 || actor.stance === 2 ? 4.1 : 5.8
  actor.low += Math.sign(delta) * Math.min(Math.abs(delta), rate * dt)
}
export function pace(p, heal, aim, sprint) {
  const base = heal ? 2 : aim ? 3.7 : sprint ? 9.3 : 7.15
  return Math.min(base, 9.3 - 5.95 * crouching(p) - 1.89 * crawling(p))
}
