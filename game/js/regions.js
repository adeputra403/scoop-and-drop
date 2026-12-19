// The six fire regions. Each region owns a palette, a terrain character and
// a time of day, so the 48 fires read as six different worlds on the contact
// sheet instead of one map recolored six times.

export const REGIONS = [
  {
    id: 'pine', name: 'Pine Valley', night: false, baseHeight: 60, roughness: 150, snowline: 9999,
    sky: ['#7fb2d9', '#c8d9c8', '#e8d9a8'], ridgeFar: '#6d8a7a', ridgeNear: '#4c6b52',
    forest: '#3e6b34', forestDark: '#2f5527', field: '#8aa653', rock: '#8a7f6a', snow: '#eef3f6',
    sand: '#c9b078', water: '#2e7fb8', waterHi: '#7cc4ea', sun: '#fff3c4',
  },
  {
    id: 'canyon', name: 'Red Canyon', night: false, baseHeight: 90, roughness: 190, snowline: 9999,
    sky: ['#8fb6d9', '#e8c9a0', '#f4a96a'], ridgeFar: '#a86a4e', ridgeNear: '#7e4a34',
    forest: '#6b6b3a', forestDark: '#54542c', field: '#b08a4e', rock: '#9c5a3c', snow: '#f2e8dc',
    sand: '#d9a05e', water: '#3a8fb0', waterHi: '#8fd0e8', sun: '#ffe9b0',
  },
  {
    id: 'alpine', name: 'Alpine Lakes', night: false, baseHeight: 140, roughness: 230, snowline: 210,
    sky: ['#6fa8dc', '#bcd9ee', '#eaf4fb'], ridgeFar: '#7d94a8', ridgeNear: '#5b7488',
    forest: '#33543e', forestDark: '#27422f', field: '#7d9c5e', rock: '#7c8894', snow: '#f4f9fc',
    sand: '#b9bfae', water: '#2b7fc4', waterHi: '#9ad4f2', sun: '#ffffff',
  },
  {
    id: 'coast', name: 'Coastal Bluffs', night: false, baseHeight: 50, roughness: 140, snowline: 9999,
    sky: ['#93b8cc', '#cfdde0', '#ece5cf'], ridgeFar: '#7a938a', ridgeNear: '#5d7a68',
    forest: '#446b3c', forestDark: '#35552e', field: '#93a95c', rock: '#8d8a7c', snow: '#eef3f6',
    sand: '#dcc491', water: '#2f8fae', waterHi: '#8fd4e2', sun: '#fff6d8',
  },
  {
    id: 'savanna', name: 'Savanna Plateau', night: false, baseHeight: 70, roughness: 110, snowline: 9999,
    sky: ['#87b4d4', '#e3d3a4', '#f2c078'], ridgeFar: '#a8905e', ridgeNear: '#86703f',
    forest: '#7a7a3c', forestDark: '#60602e', field: '#c2a452', rock: '#9a7a52', snow: '#f2e8dc',
    sand: '#e0bc72', water: '#3d94b4', waterHi: '#93d2e4', sun: '#ffedb8',
  },
  {
    id: 'night', name: 'Night Ridge', night: true, baseHeight: 110, roughness: 200, snowline: 9999,
    sky: ['#0d1830', '#1c2c4a', '#3a3350'], ridgeFar: '#24334e', ridgeNear: '#18253c',
    forest: '#1e3a2c', forestDark: '#152b20', field: '#2c4632', rock: '#3a4250', snow: '#c8d4e2',
    sand: '#4a4a42', water: '#1c4a72', waterHi: '#4a86b4', sun: '#dfe9f5',
  },
];

export function regionByIndex(i) { return REGIONS[i % REGIONS.length]; }
