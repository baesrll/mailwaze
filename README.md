# Mailwaze

An unofficial 3D map of delivery trucks, and a package tracker for USPS, UPS, FedEx and Amazon.

- **Trucks:** 3D trucks from all four carriers drive example routes over real streets in Manhattan, Hoboken, Jersey City and Monmouth County, New Jersey. Tap one to follow it or ride along.
- **Packages:** type a tracking number and the page works out whose it is. Paste the scan history from the carrier's page to see the trip on a 3D map of the country.
- **Stream view:** a full-screen show for going live. Penny, a robot mailbox, goes from truck to truck and talks about what's on screen.
- **What's coming to me:** uses your location, or a ZIP code, to show your post office and nearby example trucks, next to the packages you added. It links to each carrier's own page, because only they know what's headed to an address.
- **Post offices and depots:** see which trucks leave from each one.
- **Guides:** delivery speeds, official tools, trucks and postal holidays.

The routes are made up, because the carriers don't share where their trucks are. The clock is real: on delivery days, the trucks run to the time it is now. Packages are kept in your browser. Only the number of a USPS package is sent, to USPS, and only where live tracking is on. Your location is used only on your device and isn't saved.

## Live USPS tracking

With a USPS key, USPS packages update by themselves, straight from USPS's [tracking API](https://github.com/USPS/api-examples). Without one, everything else still works and scans are pasted in.

1. Sign in at [developers.usps.com](https://developers.usps.com/) with a USPS business account, add an app, and copy its consumer key and consumer secret. USPS decides which accounts may use tracking.
2. In Cloudflare, open the `mailwaze` Worker, then Settings, then Variables and Secrets. Add two secrets: `USPS_CLIENT_ID` (the consumer key) and `USPS_CLIENT_SECRET` (the consumer secret).
3. Open `/api/live` on your site. It should say `{"live":["USPS"]}`.

Never put the key in this repository. The number of a USPS package goes from the browser to `worker/index.js` and on to USPS. The answer is kept for ten minutes, so refreshing doesn't use up the USPS allowance.

Amazon has no public tracking feed, so its packages link to Amazon's own map, which shows the van when it's close. No carrier shares where its trucks are.

## Going live

Press **Stream** on the map, or add `?stream` to the address. In OBS, TikTok LIVE Studio and similar, add that address as a browser source, for example 1920 by 1080 or 1080 by 1920. On a tall screen the bottom quarter stays clear for a chat.

- `?stream=monmouth` or `?stream=ny` stays in one place, and `?stream=ups` (or `usps`, `fedex`, `amazon`) with one carrier. They go together: `?stream=monmouth,ups`.
- Move the mouse or tap for the buttons. Keys: `N` next, `A` automatic, `S` sound, `B` Penny, `M` place, `C` carrier, `V` post office, `J` package trip, `W` whole map, `F` fun fact, `O` Penny's hat, `T` light or dark, `Esc` exit.
- Your own packages and location never show in the stream. The package trips are samples.

## Run it

There is nothing to build. Serve the folder and open it:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. Opening `index.html` straight from disk won't work, because the page loads its data with `fetch`.

## Put it online

**Cloudflare Workers:** import this repository, leave the build command empty and keep the deploy command `npx wrangler deploy`. `wrangler.jsonc` holds the settings, and every push to `main` updates the site. Any other host that serves plain files works too, without live USPS tracking.

## What's in here

| Path | What it does |
| --- | --- |
| `js/main.js` | Pages, search and the frame loop |
| `js/trucks.js` | Every 3D truck, mailbox and driver |
| `js/city.js` | The street maps and the trucks' day |
| `js/places.js` | Where the New York and Monmouth County maps open, and the names on them |
| `js/stream.js` | The stream view: its tour, card and buttons |
| `js/penny.js`, `js/lines.js`, `voice/` | Penny, everything she can say, and the recordings |
| `js/live.js`, `worker/index.js` | Live USPS scans: the page's side, and the server's |
| `js/country.js` | The country map and a package's trip |
| `js/track.js` | Tracking numbers and pasted scan histories |
| `js/carriers.js`, `js/guide.js` | Facts about each carrier |
| `js/view.js` | Camera, gestures and road ribbons |
| `data/` | Streets, buildings, routes and places |
| `tools/` | Scripts that built `data/routes.json`, `data/usa.json`, `data/places.json`, `data/monmouth-*.json`, `voice/` and `js/lines.js` |

## Credits

Map data © OpenStreetMap contributors, Overture Maps Foundation, NYC Open Data, and the New Jersey Office of GIS. [three.js](https://threejs.org) is under the MIT license. The fonts, Inter and Barlow Condensed, are under the SIL Open Font License. Their licenses are in `vendor/`. Penny's voice is computer-made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0); the other sounds are made by the page.

Mailwaze isn't part of USPS, UPS, FedEx or Amazon, and none of them has endorsed it. Company names and marks belong to their owners.
