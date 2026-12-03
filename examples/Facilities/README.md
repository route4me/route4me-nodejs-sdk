# Facilities examples

Each file exports a function that accepts a configured client. Importing a file
sends no request. After building the SDK, create a script in this directory and
set `ROUTE4ME_API_KEY` in the environment:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Use these examples inside an async function. All requests use bearer
authentication at `https://wh.route4me.com/modules/api/v5.0/facilities`.

```js
const facilities = await require("./list")(client, {
  page: 1, per_page: 25, status: 1, facility_type_id: 1, search_query: "Depot",
})
const facility = await require("./get")(client, facilityId)
const types = await require("./list-types")(client)
const type = await require("./get-type")(client, 1)
```

List filters are optional; null or undefined fields are omitted. Pagination,
status and facility type filters are integers. Status values are 1 (active),
2 (inactive), and 3 (in review). Search text is a string. API response bodies,
including list pagination, are returned unchanged.

The update example writes to the supplied facility ID using PUT. Supply all four
required fields: `facility_alias`, `address`, `coordinates`, and `facility_types`.
Coordinates are numeric `{lat, lng}` values. Each type assignment contains an
integer `facility_type_id` and boolean `is_default`.

```js
const updated = await require("./update")(client, facilityId, {
  facility_alias: "Main depot",
  address: facilityAddress,
  coordinates: { lat: latitude, lng: longitude },
  facility_types: [{ facility_type_id: 1, is_default: true }],
  status: 1,
})
```

This call deletes the facility identified by `facilityId`. The response is the
deleted facility in an array, as returned by the API.

```js
const deleted = await require("./remove")(client, facilityId)
```

Deletion uses `DELETE /facilities/{facilityId}`, and update uses
`PUT /facilities/{facilityId}` under the production V5 base URL.

All examples also accept a final callback when the client is configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, facilities) => {
  if (error) return console.error("Facility lookup failed")
  console.log(facilities)
})
```
