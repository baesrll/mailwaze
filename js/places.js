// The two places Mailwaze has streets for: where each map opens, how far it reaches, and the names written on it
const N = Math.PI / 2;
export const PLACES = {
  ny: {
    name: 'New York', at: 'in New York', files: n => n, more: true, yaw: 1.08, big: 1, pace: 1, far: 7000, near: 2300,
    view: { x: 5250, z: -1150, dist: 3300, yaw: N, pitch: .86, near: 60, far: 26000, edge: [-12000, 16000, -14000, 9000] },
    offices: { x: 5500, z: -900, dist: 5600, yaw: N, pitch: 1.05 }, whole: { x: 3900, z: -650, dist: 9200, yaw: N, pitch: 1 },
    town: o => o.zip === '07030' ? 'Hoboken, NJ' : o.zip.startsWith('07') ? 'Jersey City, NJ' : 'New York, NY', holds: p => p.zip.startsWith('100') || /^new york$/i.test(p.city),
    names: [['Hudson River', 3350, 1700], ['Hoboken', 2150, 1350], ['Jersey City', 900, -800], ['Midtown', 6300, 3000], ['Chelsea', 5000, 1900], ['Greenwich Village', 5000, 500], ['East Village', 6250, 250], ['SoHo', 4900, -450], ['Lower East Side', 6200, -900], ['Financial District', 4400, -2300], ['Brooklyn', 7600, -4600], ['Queens', 10800, 2700], ['Newark', -9000, 600]],
  },
  monmouth: {
    name: 'Monmouth County', at: 'in Monmouth County', files: n => 'monmouth-' + n, more: false, homes: true, yaw: N, big: 5, pace: 1.7, far: 1e6, near: 5000,
    view: { x: 10500, z: -6500, dist: 9000, yaw: N + .2, pitch: .9, near: 60, far: 90000, edge: [-37000, 22000, -25000, 25000] },
    offices: { x: 7000, z: -1500, dist: 46000, yaw: N, pitch: 1.15 }, whole: { x: -6500, z: 800, dist: 66000, yaw: N, pitch: 1.15 },
    town: o => o.city + ', NJ', holds: () => false,
    names: [['Atlantic Ocean', 23500, -2500], ['Raritan Bay', 2500, 20800], ['Sandy Hook', 17100, 20000], ['Navesink River', 13400, 10800], ['Shrewsbury River', 17600, 6200], ['Earle Naval Weapons Station', 2600, -2600], ['Monmouth Battlefield', -9900, -1900], ['Manasquan Reservoir', -500, -11900], ['Middlesex County', -17500, 10500], ['Ocean County', -9000, -20500]],
  },
};
