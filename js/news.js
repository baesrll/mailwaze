// What the stream's bottom strip says, and the live weather. Counts are the ones in guide.js and carriers.js.
import { CARRIERS } from './carriers.js';
const ABOUT = {
  LLV: 'Built from 1987 to 1994, with the steering wheel on the right to reach the mailbox.', NGDV: 'Made by Oshkosh, with a low hood and room to stand up in the back. Many are electric.', VAN: 'An everyday cargo van, for routes heavy with parcels.', BOX: 'Carries mail between the big processing center and neighborhood post offices.',
  UPSV: 'The driver’s door slides, and a pale roof lights the shelves inside.', FDXV: 'A tall walk-in van, so the courier can stand up inside.', AMZV: 'Built by Rivian. The bigger one goes about 160 miles on a charge.', AMZP: 'A tall cargo van. Small local companies run most of them for Amazon.', AMZW: 'A walk-in truck with shelves down both sides.', AMZX: 'For the big things, like furniture and TVs, with a lift at the back.', AMZF: 'Somebody’s own car. Amazon Flex drivers deliver from their trunk.', AMZQ: 'Pedal power with an electric push, and no hunt for a parking spot.',
};
const FACTS = {
  USPS: ['The Postal Service serves 170.4 million addresses.', 'The Postal Service has 236,347 delivery routes.', 'The Postal Service runs 262,740 vehicles.', 'The Postal Service handles 22.7 million packages on an average day.', 'Informed Delivery emails you photos of today’s letters, free.', 'Going away? USPS Hold Mail keeps your letters at the post office.'],
  UPS: ['UPS moved 20.8 million packages a day in 2025.', 'UPS runs roughly 125,000 vehicles.', 'More than 19,000 UPS vehicles run on alternative fuel or newer technology.', 'UPS My Choice sends alerts for packages headed to your address.'],
  FedEx: ['FedEx moves about 17 million packages a day.', 'FedEx has more than 175,000 vehicles and 697 aircraft.', 'FedEx goes to more than 220 countries and territories.', 'FedEx Delivery Manager lets you choose when and where a package comes.'],
  Amazon: ['Amazon has more than 40,000 electric Rivian vans.', 'Amazon plans to have 100,000 electric vans by 2030.', 'Amazon’s electric vans have driven more than 1 billion miles.', 'Amazon’s app shows the van on a map when it’s close.'],
};
const SPEED = { USPS: [['Priority Mail', '2 to 3 days'], ['Ground Advantage', '2 to 5 days'], ['First-Class Mail', '1 to 5 days'], ['Priority Mail Express', '1 to 3 days']] };
for (const by of ['UPS', 'FedEx']) SPEED[by] = CARRIERS[by].speeds.map(([n, a, b]) => [n, a === b ? `${a} business day${a > 1 ? 's' : ''}` : `${a} to ${b} business days`]);

/* the National Weather Service's forecast for this hour and the next few. It is asked about the two maps, never about the viewer. */
const SPOT = { ny: '40.742,-73.99', monmouth: '40.2415,-74.2582' }, kept = {}, FROM = { N: 'north', S: 'south', E: 'east', W: 'west' }, API = 'https://api.weather.gov/';
const json = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('Weather answered ' + r.status); return r.json(); };
export function weather(k) { // the latest, or null; asks again every 15 minutes. Claude's own viewer lets no page fetch from outside, so there it stays null.
  const w = kept[k] ||= { asked: 0, hours: [], alert: '' }; if (!window.claude && Date.now() - w.asked > 9e5) { w.asked = Date.now(); load(k, w).catch(e => { console.warn(e.message); w.asked -= 6e5; }); }
  const i = w.hours.findIndex(h => h.end > Date.now()); return i < 0 ? null : { ...w.hours[i], next: w.hours.slice(i + 1, i + 4), alert: w.alert };
}
async function load(k, w) {
  w.url ||= (await json(API + 'points/' + SPOT[k])).properties.forecastHourly; const [f, a] = await Promise.all([json(w.url), json(API + 'alerts/active?point=' + SPOT[k]).catch(() => null)]);
  w.hours = f.properties.periods.slice(0, 30).map(p => ({ end: +new Date(p.endTime), hour: new Date(p.startTime).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric' }), temp: p.temperature, words: p.shortForecast, wind: parseInt(p.windSpeed.match(/\d+(?!.*\d)/)?.[0] || 0), from: [...p.windDirection].slice(-2).map(c => FROM[c]).join(''), wet: p.probabilityOfPrecipitation?.value || 0 }));
  w.alert = a?.features?.map(x => x.properties).filter(x => x.status === 'Actual').map(x => x.event)[0] || '';
}
export const mood = w => !w ? '' : /snow|sleet|ice|flurr/i.test(w.words) ? 'wx-snow' : /rain|shower|drizzle|storm/i.test(w.words) ? 'wx-rain' : w.temp <= 32 ? 'wx-cold' : w.temp >= 88 ? 'wx-hot' : w.wind >= 22 ? 'wx-wind' : w.temp >= 55 && w.temp <= 80 && /sun|clear|fair/i.test(w.words) ? 'wx-nice' : '';

export function createNews(app) { // next(scene, coming) gives [label, words], the thing on screen first and then a bit of everything
  let n = 0; const at = {}, turn = (k, l) => l[(at[k] = (at[k] ?? -1) + 1) % l.length], CO = Object.keys(FACTS);
  const ITEMS = [
    () => { const w = weather(app.here()); return w && [w.alert ? 'Weather alert' : 'Weather', w.alert ? `${w.alert} in effect ${app.place()}.` : `${w.temp}° ${app.place()}, ${w.words.toLowerCase()}.${w.wind > 2 ? ` Wind ${w.wind} mph from the ${w.from}.` : ''}`]; },
    (s, next) => next && ['Coming up', next],
    s => { const by = s?.by || turn('co', CO); return ['Did you know', turn(by, FACTS[by])]; },
    () => ['Today', `The trucks on this map have made ${app.done().stops.toLocaleString('en-US')} stops.`],
    () => { const h = app.holiday(); return h.today ? ['Holiday', `It’s ${h.today}. Post offices are closed.`] : h.days < 60 && ['Mail holiday', `No regular mail on ${h.when}, ${h.name}.`]; },
    () => { const w = weather(app.here()); return w?.next.length > 2 && ['Next hours', w.next.map(h => `${h.hour} ${h.temp}°${h.wet >= 30 ? `, ${h.wet}% chance of rain or snow` : ''}`).join('  ·  ')]; },
    s => { const by = SPEED[s?.by] ? s.by : turn('sp', Object.keys(SPEED)), [a, b] = turn('s' + by, SPEED[by]); return ['How fast', `${a.startsWith(by) ? a : by + ' ' + a}: ${b}.`]; },
    () => ['On the map', `${app.out()} trucks out ${app.place()}, from four carriers.`],
  ];
  return { next(s, coming) { if (s?.kind === 'truck' && !s.told) { s.told = true; return ['This truck', ABOUT[s.k]]; } for (let i = 0; i < ITEMS.length; i++) { const x = ITEMS[n++ % ITEMS.length](s, coming); if (x) return x; } return ['Mailwaze', 'An unofficial map, made for fun.']; } };
}
