# Mailwaze

An unofficial 3D map of delivery trucks, and a package tracker for USPS, UPS, FedEx and Amazon.

- **Trucks:** 3D trucks from all four carriers drive example routes over real streets in Manhattan, Hoboken, Jersey City and Monmouth County, New Jersey. Tap one to follow it or ride along.
- **Packages:** type a tracking number and the page works out whose it is. Paste the scan history from the carrier's page to see the trip on a 3D map of the country.
- **Post offices and depots:** see which trucks leave from each one.
- **Guides:** delivery speeds, official tools, trucks and postal holidays.

The trucks and their times are made up, because the carriers don't share where their trucks are. Packages are kept in your browser and sent nowhere.

## Run it

There is nothing to build. Serve the folder and open it:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. Opening `index.html` straight from disk won't work, because the page loads its data with `fetch`.

## Put it online

**Cloudflare Workers:** import this repository, leave the build command empty and keep the deploy command `npx wrangler deploy`. `wrangler.jsonc` holds the settings, and every push to `main` updates the site. Any other host that serves plain files works too.

## What's in here

| Path | What it does |
| --- | --- |
| `js/main.js` | Pages, search and the frame loop |
| `js/trucks.js` | Every 3D truck, mailbox and driver |
| `js/city.js` | The street maps and the trucks' day |
| `js/places.js` | Where the New York and Monmouth County maps open, and the names on them |
| `js/country.js` | The country map and a package's trip |
| `js/track.js` | Tracking numbers and pasted scan histories |
| `js/carriers.js`, `js/guide.js` | Facts about each carrier |
| `js/view.js` | Camera, gestures and road ribbons |
| `data/` | Streets, buildings, routes and places |
| `tools/` | Scripts that built `data/routes.json`, `data/usa.json`, `data/places.json` and `data/monmouth-*.json` |

## Credits

Map data © OpenStreetMap contributors, Overture Maps Foundation, NYC Open Data, and the New Jersey Office of GIS. [three.js](https://threejs.org) is under the MIT license. The fonts, Inter and Barlow Condensed, are under the SIL Open Font License. Their licenses are in `vendor/`.

Mailwaze isn't part of USPS, UPS, FedEx or Amazon, and none of them has endorsed it. Company names and marks belong to their owners.
