# Driver review examples

Each file exports a function that accepts a configured SDK client. Importing a file
sends no request. After building the SDK, create a script in this directory:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Set the API key in the environment and use the following calls inside an async
function. The account needs the driver rating module. Requests use bearer
authentication at `https://wh.route4me.com/modules/api/v5.0/driver-reviews`.
API responses are returned unchanged, including pagination fields.

```js
const reviews = await require("./list")(client, {
  rating: 4, member_id: "12345", start: "2026-01-01", end: "2026-01-31",
  page: 1, per_page: 25,
})
const review = await require("./get")(client, ratingId)
```

Supply `page` with `per_page` and `start` with `end`. Both pairs are optional. Null or undefined filter fields are omitted. Dates are
strings; ratings and pagination are integers. Large member IDs can be digit
strings. Use a real review's `rating_id` for the ID examples.

The next examples write the supplied data. Provide your own tracking number and
review text. POST, PUT and PATCH require `tracking_number` and a `rating` from 0 to 4.

```js
const created = await require("./create")(client, {
  tracking_number: trackingNumber, rating: 3, review: "Delivery arrived on time",
})
const updated = await require("./update")(client, ratingId, {
  tracking_number: trackingNumber, rating: 4, review: "Updated review",
})
const patched = await require("./patch")(client, ratingId, {
  tracking_number: trackingNumber, rating: 4, review: "Updated text",
})
```

`update` uses PUT and `patch` uses PATCH on `/{rating_id}`. Both use the production
V5 path, including `/modules` in the configured base URL.

```js
const settings = await require("./get-settings-by-member")(client)
const stored = await require("./upload-settings")(client, {
  question: "How was your delivery?",
  logo_background_color: "#FFFFFF",
  logo_picture: "data:image/png;base64," + imageBuffer.toString("base64"),
})
```

Settings uploads use JSON. `logo_picture` is a Base64 data URL with the image MIME type. `getSettingsByMember` uses the authenticated account; the public
tracking-number review-page lookup is a separate endpoint and is not implemented
here.

All examples also accept a final callback when the client is configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, reviews) => {
  if (error) return console.error("Driver review lookup failed")
  console.log(reviews)
})
```
