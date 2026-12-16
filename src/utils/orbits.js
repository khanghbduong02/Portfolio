export const orbitalPeriods = {
  alpha: 96,
  beta: 78,
  gamma: 62,
  delta: 50,
  epsilon: 40,
  zeta: 32,
  eta: 26,
}

// Orbit radii in world units for the Three.js scene.
// Scaled so the orbits fill the stage like the earlier CSS version.
export const orbitalRadii = {
  alpha: 16.5,
  beta: 14.93,
  gamma: 13.36,
  delta: 11.79,
  epsilon: 10.21,
  zeta: 8.64,
  eta: 7.07,
}

export const orbitalTrajectories = {
  8: [
    { track: 'alpha', phase: 0 },
    { track: 'beta', phase: 12.5 },
    { track: 'gamma', phase: 25 },
    { track: 'delta', phase: 37.5 },
    { track: 'epsilon', phase: 50 },
    { track: 'zeta', phase: 62.5 },
    { track: 'eta', phase: 75 },
    { track: 'alpha', phase: 87.5 },
  ],
  7: [
    { track: 'alpha', phase: 0 },
    { track: 'beta', phase: 13.889 },
    { track: 'gamma', phase: 27.778 },
    { track: 'delta', phase: 41.667 },
    { track: 'epsilon', phase: 55.556 },
    { track: 'zeta', phase: 69.444 },
    { track: 'eta', phase: 83.333 },
  ],
  4: [
    { track: 'alpha', phase: 0 },
    { track: 'beta', phase: 25 },
    { track: 'gamma', phase: 50 },
    { track: 'delta', phase: 75 },
  ],
  3: [
    { track: 'alpha', phase: 0 },
    { track: 'beta', phase: 33.333 },
    { track: 'gamma', phase: 66.667 },
  ],
}

export const getOrbitalTrajectory = (skillCount, index) => {
  const trajectories = orbitalTrajectories[skillCount]
  if (trajectories) return trajectories[index % trajectories.length]
  return { track: 'alpha', phase: (index / skillCount) * 100 }
}

// Planet diameters in world units for the Three.js scene.
// Scaled to match the sizes of the earlier CSS planets.
export const skillNodeSizes = {
  featured: 8.2,
  strong: 6.3,
  working: 5.1,
  foundation: 4.3,
}
