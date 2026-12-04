# Driver review examples

Each file exports a function that accepts a configured SDK client. Importing a file
sends no request. After building the SDK, create a script in this directory:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Set the API key in the environment and use the following calls inside an async
function. The authenticated operations need the driver rating module and use bearer
authentication at `https://wh.route4me.com/modules/api/v5.0/driver-reviews`.
The public tracking-number settings lookup below sends no account credentials.
API responses are returned unchanged, including pagination fields.

```js
const reviews = await require("./list")(client, {
  rating: 5, member_id: "12345", start: "2026-01-01", end: "2026-01-31",
  page: 1, per_page: 25,
})
const review = await require("./get")(client, ratingId)
```

Filters are optional. Null or undefined filter fields are omitted. Dates are
strings; ratings and pagination are integers. Large member IDs can be digit
strings. Use a real review's `rating_id` for the ID examples.

The next examples write the supplied data. Provide your own tracking number and
review text. Review bodies are JSON objects; `rating` is numeric.

```js
const created = await require("./create")(client, {
  tracking_number: trackingNumber, rating: 4.5, review: "Delivery arrived on time",
})
const updated = await require("./update")(client, ratingId, {
  tracking_number: trackingNumber, rating: 5, review: "Updated review",
})
const patched = await require("./patch")(client, ratingId, { review: "Updated text" })
```

`update` uses PUT and `patch` uses PATCH on `/{rating_id}`. Both use the production
V5 path, including `/modules` in the configured base URL.

```js
const settings = await require("./get-settings-by-member")(client)
const stored = await require("./upload-settings")(client, {
  question: "How was your delivery?",
  logo_background_color: "#FFFFFF",
  logo_picture: imageBuffer.toString("base64"),
})
```

Settings uploads use JSON. `logo_picture` is Base64 image data, not a local path or
multipart file. `getSettingsByMember` uses the authenticated account.

To retrieve the public review-page settings for a tracking number, use the same
configured client:

```js
const publicSettings = await require("./get-settings-by-tracking-number")(client, trackingNumber)
```

`getSettingsByTrackingNumber(trackingNumber, callback)` sends a bodyless GET to
`/api/v5.0/driver-reviews/settings/get` under the configured `baseUrl5`. Its only
query parameter is `tracking_number`; no API key or Authorization header is sent.
The tracking number must be a nonempty string and is encoded without trimming or
changing it. The complete decoded response is returned, including `data` and any
additional fields. Existing client construction and authenticated methods are
unchanged. The example also accepts a callback and sends no requests on import.

The current [Java manager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/driverreview/DriverReviewManager.java)
documents this endpoint's public, no-key behavior. The official
[cURL example](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Linux/DriverRating/DriverReviewSettings/get_driver_review_settings.sh)
and its adjacent JSON response demonstrate the path, tracking-number query and
settings envelope. Although that historical script also supplies an API key,
this public lookup follows the current Java documentation and omits credentials.

All examples also accept a final callback when the client is configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, reviews) => {
  if (error) return console.error("Driver review lookup failed")
  console.log(reviews)
})
```
