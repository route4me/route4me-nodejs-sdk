# Avoidance zone examples

Each file exports a function that takes a configured SDK client. Importing a file
sends no request. After building the SDK, create a script in this directory and
set `ROUTE4ME_API_KEY` in your environment:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Use the following examples inside an async function. The existing V4 methods use
`/api.v4/avoidance.php`; their responses are returned without reshaping them.

## List and retrieve with V4

```js
const listZones = require("./list-avoidance-zones")
const getZone = require("./get-avoidance-zone")

const zones = await listZones(client)
const zone = await getZone(client, territoryId)
console.log(zones, zone)
```

Use a `territory_id` from your own account for `territoryId`.

## Update with V4

The update example replaces the supplied zone's name, color, and shape with a
5 km circle. Edit the sample values before invoking it.

```js
const updateZone = require("./update-avoidance-zone")
const updated = await updateZone(client, territoryId)
console.log(updated)
```

## Remove with V4

This example deletes the zone identified by `territoryId`.

```js
const removeZone = require("./remove-avoidance-zone")
const result = await removeZone(client, territoryId)
console.log(result)
```

## List and filter with V5

`AvoidanceZonesV5.list` calls `/modules/api/v5.0/avoidance` on `wh.route4me.com`
with bearer authentication. Its response contains zones under `results`.

```js
const listZonesV5 = require("./list-avoidance-zones-v5")

const all = await listZonesV5(client)
const nearby = await listZonesV5(client, {
  position_lat: 40.5,
  position_lng: -74.5,
  distance: 1000,
  search_query: "Downtown",
})
console.log(all.results, nearby.results)
```

Filters are optional. Latitude and longitude must be supplied together as numbers;
`distance` is also numeric and `search_query` is a string. Null or undefined filter
fields are omitted. A partial coordinate pair is reported before sending a request.

For callbacks, create a client without `{ promise: true }` and pass the callback
as the last argument to any example:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list-avoidance-zones")(callbackClient, (error, zones) => {
  if (error) {
    console.error("Avoidance zone lookup failed.")
    return
  }
  console.log(zones)
})
```
