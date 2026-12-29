# Everything Penny says in the stream. Records it with Kokoro (Apache 2.0) into voice/<pack>.mp3 and writes js/lines.js: name -> [caption, seconds, pack, first byte, length].
# usage: python tools/voice.py <folder with kokoro.onnx and voices.bin>     needs kokoro-onnx, soundfile and ffmpeg. Lines already recorded with the same words are kept.
import json, os, re, subprocess, sys, hashlib
import numpy as np, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); VOICE, SPEED = 'af_heart', 1.04
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
CORE = {
 'hi-morning': 'Good morning! I’m Penny, and I’m out with the delivery trucks.', 'hi-afternoon': 'Good afternoon! I’m Penny, and I’m out with the delivery trucks.', 'hi-evening': 'Good evening! I’m Penny, and I’m out with the delivery trucks.',
 'join-1': 'If you’re just joining us, I’m Penny, and this is Mailwaze.', 'join-2': 'You’re watching Mailwaze. Every truck here has somewhere to be.', 'join-3': 'Thanks for riding along. I like the company.',
 'note-1': 'A quick note. The streets are real, but these routes are made up. The carriers don’t share where their trucks are.', 'note-2': 'Just so you know, these are example routes. No real driver is being followed.',
 'ny': 'Let’s head to New York.', 'monmouth': 'Off to Monmouth County, New Jersey.', 'wide-ny': 'Here’s the whole map, from Hoboken to the East River.', 'wide-monmouth': 'Here’s all of Monmouth County, from Allentown to the ocean.',
 'wx-rain': 'It’s a wet one out there. Wipers on.', 'wx-snow': 'Snow in the forecast. Take it slow, everybody.', 'wx-cold': 'It’s freezing out there. Gloves on, everybody.', 'wx-hot': 'It’s a hot one. Leave some water out for your carrier.', 'wx-wind': 'It’s windy today. Hold on to your letters.', 'wx-nice': 'And it’s a lovely day for a delivery.',
 'day': 'A new day! The trucks are heading out again.',
 'next-1': 'Let’s see who else is out there.', 'next-2': 'On to the next one.', 'next-3': 'Who’s up next?', 'next-4': 'Let’s find another truck.',
 'is-LLV': 'It’s the classic mail truck.', 'is-NGDV': 'It’s one of the new mail trucks.', 'is-VAN': 'It’s a mail van, full of parcels.', 'is-BOX': 'It’s a box truck, moving mail between buildings.', 'is-UPSV': 'It’s a brown UPS truck.', 'is-FDXV': 'It’s a FedEx step van.', 'is-AMZV': 'It’s an Amazon electric van.', 'is-AMZP': 'It’s an Amazon cargo van.', 'is-AMZW': 'It’s an Amazon step van.', 'is-AMZX': 'It’s an Amazon box truck, for the big stuff.', 'is-AMZF': 'It’s an Amazon Flex driver, in their own car.', 'is-AMZQ': 'It’s an Amazon cargo bike.', 'AMZV-1': 'Rivian builds this electric van for Amazon.', 'AMZV-2': 'The bigger van goes about 160 miles on a charge.', 'AMZV-3': 'See the red ring on the back? That’s a light.', 'AMZP-1': 'Small local companies run most of these vans for Amazon.', 'AMZW-1': 'There are shelves down both sides in there.', 'AMZX-1': 'Couches, TVs, treadmills. That’s what this one carries.', 'AMZF-1': 'Flex drivers pick their own hours in an app.', 'AMZQ-1': 'Pedal power, with a little electric push.', 'Amazon-3': 'Look for a photo when your package lands. Amazon sends one.', 'Amazon-4': 'Amazon delivers seven days a week.',
 'ride-1': 'Hop on, we’re riding along.', 'ride-2': 'Let’s get a closer look.', 'ride-3': 'Hold on to your letters. Here we go.',
 'stop-1': 'And that’s a stop. Somebody’s getting something.', 'stop-2': 'Quick walk to the door.', 'stop-3': 'Another one delivered.', 'stop-4': 'Straight to the front door.', 'stop-5': 'Nice parking.',
 'home': 'Back home to load up again.', 'last': 'This is the last stop of the trip.',
 'pack': 'Now let’s follow a package across the country.', 'pack-note': 'It’s a sample, not somebody’s real package.', 'pack-sample': 'Hiking boots, Los Angeles to New York.', 'pack-sample-ups': 'A desk lamp, from Chicago to New York.', 'pack-sample-fedex': 'Headphones, all the way from Seattle.', 'pack-sample-amazon': 'Coffee filters, coming from Pittsburgh.', 'pack-end': 'That’s a long way for one little box.',
 'tip-1': 'Waiting for a package? Type its number into Mailwaze, and it tells you which carrier has it.', 'tip-2': 'A number that starts with one Z belongs to UPS.', 'tip-3': 'A number that starts with T B A is an Amazon delivery.', 'tip-4': 'Out for delivery means it’s on the truck today.', 'tip-5': 'Missed a delivery? Look for the slip on your door.',
 'joke-1': 'I’m a mailbox. People tell me everything, in writing.', 'joke-2': 'My favorite letter? Any one that isn’t a bill.', 'joke-3': 'I know a joke about stamps, but it might not stick.', 'joke-4': 'What starts with P, ends with E, and has thousands of letters? The post office.', 'joke-5': 'I never take a day off. I’m bolted to the sidewalk.', 'joke-6': 'I do everything to the letter.',
 'fact-1': 'Benjamin Franklin was the first Postmaster General, in 1775.', 'fact-2': 'ZIP codes arrived in 1963.', 'fact-3': 'The first United States stamps came out in 1847. They showed Franklin and Washington.', 'fact-4': 'The Pony Express lasted only about eighteen months.', 'fact-5': 'Mules still carry the mail to Supai, a village in the Grand Canyon.',
 'USPS-1': 'The Postal Service delivers to more than 170 million addresses.', 'USPS-2': 'There are more than 236,000 mail routes in the country.', 'USPS-3': 'The Postal Service handles more than 22 million packages on an average day.', 'USPS-4': 'Informed Delivery is free. It shows you pictures of the letters coming today.', 'USPS-5': 'Sending books? Media Mail is the cheapest way.', 'USPS-6': 'A letter with a stamp usually takes one to five days.',
 'LLV-1': 'These trucks were built from 1987 to 1994, and they’re still working.', 'LLV-2': 'The steering wheel is on the right, so the carrier can reach the mailbox.', 'NGDV-1': 'The new truck has a low hood and a huge windshield.', 'NGDV-2': 'There’s finally room to stand up in the back.', 'NGDV-3': 'Many of the new mail trucks are electric.', 'BOX-1': 'This one doesn’t go door to door. It carries mail for the whole neighborhood.',
 'UPS-1': 'UPS calls this a package car, not a truck.', 'UPS-2': 'UPS started in Seattle, in 1907.', 'UPS-3': 'UPS delivers more than 20 million packages a day.', 'UPS-4': 'The pale roof lets daylight in, right over the shelves.', 'UPS-5': 'UPS has about 125,000 vehicles.',
 'FedEx-1': 'On its first night, in 1973, FedEx moved 186 packages.', 'FedEx-2': 'FedEx has close to 700 aircraft.', 'FedEx-3': 'FedEx moves about 17 million packages a day.', 'FedEx-4': 'The van is tall, so the courier can stand up inside.', 'FedEx-5': 'FedEx goes to more than 220 countries and territories.',
 'Amazon-1': 'A number that starts with T B A is one of these.', 'Amazon-2': 'Amazon has more than 40,000 electric vans.', 'Amazon-5': 'Amazon plans to have 100,000 electric vans by 2030.',
}
for n in range(10, 200, 10): CORE[f'out-{n}'] = f'About {n} trucks are out right now.'
for n in [1, 2, 3, 5, 10, 20, 30]: CORE[f'left-{n}'] = 'One more stop after this.' if n == 1 else f'{n} more stops on this trip.'
for k, d in {'new-year-s-day': 'New Year’s Day', 'martin-luther-king-jr-day': 'Martin Luther King Junior Day', 'washington-s-birthday': 'Washington’s Birthday', 'memorial-day': 'Memorial Day', 'juneteenth': 'Juneteenth', 'independence-day-observed': 'Independence Day', 'labor-day': 'Labor Day', 'columbus-day': 'Columbus Day', 'veterans-day': 'Veterans Day', 'thanksgiving': 'Thanksgiving', 'christmas': 'Christmas'}.items(): CORE['holiday-' + k] = f'The next postal holiday is {d}. No regular mail that day.'
PLACE = {'ny': {
  'ny-1': '“Neither snow nor rain” is carved on the Farley Building, but it isn’t an official motto.', 'ny-2': 'Mail once shot through tubes under these streets, pushed by air.', 'ny-3': 'In Manhattan, one big building can have a ZIP code to itself.'}, 'monmouth': {
  'monmouth-1': 'There are 61 post offices on this map of Monmouth County.', 'monmouth-2': 'Sandy Hook has the oldest working lighthouse in the country. It was first lit in 1764.', 'monmouth-3': 'The Battle of Monmouth was fought near Freehold, in June of 1778.', 'monmouth-4': 'That long finger of sand in the north is Sandy Hook.'}}
def called(o):
    n = o['name']; by = o.get('by')
    if by: r = n[len(by) + 1:]; return f'the {by} depot ' + ('on ' if re.search('Street|Avenue', r) else 'in ') + r
    if o.get('plant'): return 'the Morgan mail processing center'
    return n if n.endswith('Station') else 'the main Jersey City post office' if n == 'Jersey City Main' else f'the {n} post office'
for k, f in (('ny', 'routes'), ('monmouth', 'monmouth-routes')):
    d = json.load(open(f'{ROOT}/data/{f}.json')); used = {r['po'] for r in d['routes']}
    for i in sorted(used): n = called(d['offices'][i]); s = slug(d['offices'][i]['name']); PLACE[k]['from-' + s] = f'This one’s out of {n}.'; PLACE[k]['at-' + s] = f'And here’s {n}.'
SAY = [('USPS', 'U S P S'), ('ZIP', 'zip'), ('Rivian', 'Rivvy-un'), ('1775', 'seventeen seventy-five'), ('Supai', 'Soo-pie')] # how it is spoken, where that differs from the caption
def spoken(t):
    for a, b in SAY: t = t.replace(a, b)
    return t.replace('’', "'").replace('“', '').replace('”', ',')
if __name__ == '__main__':
    from kokoro_onnx import Kokoro
    src = sys.argv[1]; work = src + '/clips'; os.makedirs(work, exist_ok=True); tts = Kokoro(src + '/kokoro.onnx', src + '/voices.bin'); packs = {'core': CORE, **PLACE}
    name = lambda t: work + '/' + hashlib.sha1((VOICE + str(SPEED) + spoken(t)).encode()).hexdigest()[:16]
    def make(t):
        if os.path.exists(name(t) + '.mp3'): return
        a, hz = tts.create(spoken(t), voice=VOICE, speed=SPEED, lang='en-us'); on = np.flatnonzero(np.abs(a) > .012); a = a[max(0, on[0] - 900):on[-1] + 2600]; a = a / np.abs(a).max() * .86; sf.write(name(t) + '.wav', a, hz)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', name(t) + '.wav', '-ac', '1', '-ar', '24000', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', name(t) + '.mp3'], check=True)
    todo = [t for p in packs.values() for t in p.values()]; stop = float(sys.argv[2]) if len(sys.argv) > 2 else 1e9; import time; t0 = time.time()
    for i, t in enumerate(todo):
        if time.time() - t0 > stop: print('so far', i, 'of', len(todo)); sys.exit(3)
        make(t)
    os.makedirs(ROOT + '/voice', exist_ok=True); out = {}
    for p, lines in packs.items():
        data = b''
        for k, t in lines.items(): b = open(name(t) + '.mp3', 'rb').read(); i = sf.info(name(t) + '.wav'); out[k] = [t, round(i.frames / i.samplerate, 2), p, len(data), len(b)]; data += b
        open(f'{ROOT}/voice/{p}.mp3', 'wb').write(data); print(p, len(lines), 'lines', len(data) // 1024, 'KB')
    open(ROOT + '/js/lines.js', 'w').write('// Everything Penny can say: [caption, seconds, file in voice/, first byte, length]. Written by tools/voice.py.\nexport const LINES = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in out.items()) + '};\n')
