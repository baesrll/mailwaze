# Mailwaze

An unofficial 3D map of delivery trucks, and a package tracker for USPS, UPS, FedEx and Amazon.

- **Trucks:** 3D trucks from all four carriers drive example routes over real streets in Manhattan, Hoboken, Jersey City and Monmouth County, New Jersey. Tap one to follow it or ride along.
- **Packages:** type a tracking number and the page works out whose it is. Paste the scan history from the carrier's page to see the trip on a 3D map of the country.
- **Stream view:** a full-screen show for going live. Penny, a robot mailbox, goes from truck to truck and talks about what's on screen.
- **What's coming to me:** uses your location, or a ZIP code, to show your post office and nearby example trucks, next to the packages you added. It links to each carrier's own page, because only they know what's headed to an address.
- **Post offices and depots:** see which trucks leave from each one.
- **Guides:** delivery speeds, official tools, trucks and postal holidays.

The routes and the drivers' names are made up, because the carriers don't share where their trucks are or who drives them. The clock is real: it's the time in New York right now, day or night. Packages are kept in your browser. Where live tracking is on, the number of a USPS package is sent to USPS and of a UPS, FedEx or Amazon one to 17TRACK, and nothing else is. Your location is used only on your device and isn't saved.

## Live package tracking

With a key, a carrier's packages update by themselves. Without one, everything else still works and scans are pasted in. Keys go in Cloudflare: open the `mailwaze` Worker, then Settings, then Variables and Secrets, and add each one as a secret. Never put a key in this repository.

**USPS**, straight from [USPS's own service](https://developers.usps.com/getting-started). Tracking comes with a free developer account.

1. Make a USPS business account from that page, then add an app under My Apps.
2. Add its consumer key as `USPS_CLIENT_ID` and its consumer secret as `USPS_CLIENT_SECRET`.

**UPS, FedEx and Amazon**, by way of [17TRACK](https://api.17track.net). One key turns on all three.

1. Make a 17TRACK API account and copy its security key. New accounts get 200 free packages, once, shared by the three. Each package uses one, however often it is checked.
2. Add the key as `TRACK17_KEY`.

Amazon has no public tracking service. 17TRACK covers numbers that start with TBA on Amazon Shipping and on orders Amazon delivers for other stores. Many orders from Amazon.com itself show only in the buyer's account, and the page says so and links there.

To check, open `/api/live` on your site. It lists the carriers that are on. The number goes from the browser to `worker/index.js` and on to USPS or 17TRACK, and answers are kept for ten minutes. Lookups are limited per visitor, but anyone who opens the site can use them.

No carrier shares where its trucks are, so the trucks on the street map stay examples.

## Going live

Press **Stream** on the map, or add `?stream` to the address. In OBS, TikTok LIVE Studio and similar, add that address as a browser source, for example 1920 by 1080 or 1080 by 1920. On a tall screen the bottom quarter stays clear for a chat.

- `?stream=monmouth` or `?stream=ny` stays in one place, and `?stream=ups` (or `usps`, `fedex`, `amazon`) with one carrier. They go together: `?stream=monmouth,ups`.
- Move the mouse or tap for the buttons. Keys: `N` next, `A` automatic, `S` sound, `B` Penny, `M` place, `C` carrier, `V` post office, `J` package trip, `W` whole map, `F` fun fact, `I` info strip, `O` Penny's hat, `T` light or dark, `Esc` exit.
- The strip along the bottom has live weather and alerts from the [National Weather Service](https://www.weather.gov/documentation/services-web-api), the next postal holiday, what's coming up and carrier facts. Stop and mile counts are the simulation's own.
- Your own packages and location never show in the stream. The package trips are samples.

## Run it

There is nothing to build. Serve the folder and open it:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. Opening `index.html` straight from disk won't work, because the page loads its data with `fetch`.

## Put it online

**Cloudflare Workers:** import this repository, leave the build command empty and keep the deploy command `npx wrangler deploy`. `wrangler.jsonc` holds the settings, and every push to `main` updates the site. Any other host that serves plain files works too, without live tracking.

## What's in here

| Path | What it does |
| --- | --- |
| `js/main.js` | Pages, search and the frame loop |
| `js/trucks.js` | Every 3D truck, mailbox and driver |
| `js/city.js` | The street maps and the trucks' day |
| `js/buildings.js` | The 3D houses, shops, yards and trees |
| `js/places.js` | Where the New York and Monmouth County maps open, and the names on them |
| `js/drivers.js` | The drivers' made-up names |
| `js/stream.js` | The stream view: its tour, card and buttons |
| `js/news.js` | The stream's info strip and live weather |
| `js/penny.js`, `js/lines.js`, `voice/` | Penny, everything she can say, and the recordings |
| `js/live.js`, `worker/index.js` | Live package scans: the page's side, and the server's |
| `js/country.js` | The country map and a package's trip |
| `js/track.js` | Tracking numbers and pasted scan histories |
| `js/carriers.js`, `js/guide.js` | Facts about each carrier |
| `js/view.js` | Camera, gestures and road ribbons |
| `data/` | Streets, buildings, routes and places |
| `tools/` | Scripts that built `data/routes.json`, `data/usa.json`, `data/places.json`, `data/monmouth-*.json`, `voice/` and `js/lines.js` |

## Credits

Map data © OpenStreetMap contributors, Overture Maps Foundation, NYC Open Data, and the New Jersey Office of GIS. [three.js](https://threejs.org) is under the MIT license. The fonts, Inter and Barlow Condensed, are under the SIL Open Font License. Their licenses are in `vendor/`. Penny's voice is computer-made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0); the other sounds are made by the page.

Mailwaze isn't part of USPS, UPS, FedEx or Amazon, and none of them has endorsed it. Company names and marks belong to their owners.
