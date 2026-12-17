# Assets and attribution

## People and motion

OpenAI image generation produced fictional adult portraits. Higgsfield generated the five short Heat videos. The app plays local files and never calls either service. It contains no real phone capture, personal photo library, exported chat or private account record. All likenesses and biographies remain fictional.

- Every profile has two to four gallery entries. `Database/galleries.py` assigns each gallery. `Web/data/previews.js` maps 411 entries to local thumbnails. Swift renders a 464-pixel grid version and a 1,440-pixel detail version on the long edge, with a Lanczos resize and mild sharpening. Every source frame is at least 1,024 pixels tall. The [generation log](Portrait-prompts.json) records 179 new pairs made with fictional reference portraits. Facial details, backgrounds and accessories can vary between scenes.
- Five roughly eight-second vertical clips belong to Trail mix, Finn, Milo, Sunday and Dev. Their profile galleries include a frame from the corresponding clip. A sixth video is sample media for the owner. Group pictures illustrate a gathering and may differ from individual headshots.
- The double flame for a joint Tap is a separate vector symbol. The ordinary flame art and 96-frame Tap motion strip are isolated interaction artwork derived from the supplied reference. The [mask](https://cdn.prod.website-files.com/641dc6058ca7b72a1422b5d7/651ddebd6b42b70beecc1365_a0bd31a437df19d7757f3b6fd5ab21c3_phone-logo.svg) comes from Grindr’s public brand assets. The iPhone Home Screen icon combines the mask and an orange Labs badge. Both iOS build paths compile `Native/Assets.xcassets`. The interface prefers the Apple system font and bundles DM Sans under the [SIL Open Font License](dmsans-OFL.txt).
- The Woodwork placement is a local advertising concept. The GIPHY-style picker searches an offline sample. Neither connects to an ad or media service.

The three README screenshots come from the Simulator test account. They show the first-launch tip, a mutual choice and an editable invitation. The [executive summary](Executive-summary.pdf) links directly to the repository and lists the launch requirements.

## Map data

The bundled `Web/data/nyc.js` is derived from [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/) using [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The map database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The dark styling, heat areas, pins and fictional activity are rendered locally.

A map refresh is optional. `Tools/pack-map.cjs` accepts a folder of 36 zoom-13 vector tiles named `x-y.pbf`, with x from 2410 through 2415 and y from 3077 through 3082. The packer uses `@mapbox/vector-tile@1.3.1` and `pbf@3.2.1`. The prepared extract ships with the app. The launcher needs no map token or tile downloads.

This independent study is for local evaluation. Third-party marks and artwork remain with their owners. Review asset rights before external distribution.

## Travel suggestions

Each city has a public reference point near an LGBTQ+ neighborhood. Seeded offsets of up to 320 meters on each axis give the fictional travelers stable, different locations. The local catalogue in `Web/experiments/spots.js` ranks approximate straight-line distances and shows three choices for each interest. No location permission or live lookup is needed. Venues, hours, parties and accessibility have not been verified for a visit.

| Demo city | Reference area and address |
| --- | --- |
| Los Angeles | [West Hollywood](https://rainbowdistrictweho.com/), 647 N San Vicente Blvd |
| London | [Soho](https://www.comptonsofsoho.co.uk/), 51–53 Old Compton Street |
| Mexico City | [Zona Rosa](https://mexicocity.cdmx.gob.mx/venues/zona-rosa-lgbt/?lang=en), Amberes 1 |
| New York | [West Village](https://thestonewallinn.nyc/contact), 53 Christopher St |
| Paris | [Le Marais](https://parisjetaime.com/restaurant/le-cox-p395), 15 rue des Archives |
| Miami | [South Beach](https://palacesouthbeach.com/), 1052 Ocean Drive, Miami Beach |
