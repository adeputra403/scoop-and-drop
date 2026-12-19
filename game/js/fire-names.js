// Word lists for fire and village names. Names make the 48 fires feel like
// 48 places ("Cedar Ridge Fire", "Mesa Creek Fire") instead of 48 seeds.

export const FIRE_FIRST = [
  'Cedar', 'Mesa', 'Juniper', 'Basalt', 'Ember', 'Coyote', 'Sierra', 'Granite',
  'Willow', 'Hawk', 'Juniper', 'Pumice', 'Sage', 'Tamarack', 'Obsidian', 'Falcon',
  'Aspen', 'Boulder', 'Cinder', 'Dry', 'Elk', 'Flint', 'Garnet', 'Harrier',
];
export const FIRE_SECOND = [
  'Ridge', 'Creek', 'Basin', 'Flats', 'Canyon', 'Summit', 'Hollow', 'Bluff',
  'Gulch', 'Meadow', 'Saddle', 'Draw', 'Bench', 'Fork', 'Spur', 'Valley',
];
export const VILLAGE_NAMES = [
  'Pinecrest', 'Millbrook', 'Alderford', 'Stonebridge', 'Lakeview', 'Fern Hollow',
  'Redgate', 'Solace', 'Timberline', 'Marsh End', 'Kestrel', 'Briarwood',
  'Gold Creek', 'Northfork', 'Emberton', 'Wrenfield', 'Copperton', 'Hazel Grove',
  'Port Sable', 'Dunmore', 'Ashford', 'Little Mesa', 'Ravenwood', 'Sundial',
];

export function fireName(rng) {
  const a = FIRE_FIRST[Math.floor(rng() * FIRE_FIRST.length) % FIRE_FIRST.length];
  const b = FIRE_SECOND[Math.floor(rng() * FIRE_SECOND.length) % FIRE_SECOND.length];
  return `${a} ${b} Fire`;
}

const VILLAGE_SUFFIX = ['ford', 'ton', 'haven', 'field', 'gate', 'brook', 'crest', 'more', 'wick', 'dale'];

export function villageName(rng, used) {
  for (let i = 0; i < 40; i++) {
    const n = VILLAGE_NAMES[Math.floor(rng() * VILLAGE_NAMES.length) % VILLAGE_NAMES.length];
    if (!used.has(n)) { used.add(n); return n; }
  }
  // The 48 fires need more villages than the base list holds: compose
  // fresh names from the fire word list plus a settlement suffix.
  for (let i = 0; i < 200; i++) {
    const a = FIRE_FIRST[Math.floor(rng() * FIRE_FIRST.length) % FIRE_FIRST.length];
    const b = VILLAGE_SUFFIX[Math.floor(rng() * VILLAGE_SUFFIX.length) % VILLAGE_SUFFIX.length];
    const n = a + b;
    if (!used.has(n)) { used.add(n); return n; }
  }
  return 'Pinecrest';
}
