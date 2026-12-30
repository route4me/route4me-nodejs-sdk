# Territory examples

The V4 examples use the existing `Territories` methods at
`https://api.route4me.com/api.v4/territory.php`. The new `TerritoriesV5.list`
uses `https://wh.route4me.com/modules/api/v5.0/territories`, with bearer
authentication and optional address/order filters. `AutomaticTerritories` is a
separate resource for creating clustering jobs and reading their status/results.

After installing dependencies and building the SDK, set `ROUTE4ME_API_KEY` in the
environment. Run the examples from the repository root:

```sh
node examples/Territories/list.js
node examples/Territories/get.js TERRITORY_ID
node examples/Territories/list-v5.js
```

Replace `TERRITORY_ID` with an ID from your account. The scripts print their API
response. Importing any example sends no request.

## Update a V4 territory

Create a JSON file containing the values to write, such as:

```json
{
  "territory_name": "Main depot",
  "territory_color": "ff0000",
  "territory": {
    "type": "circle",
    "data": ["40.5,-74.5", "1000"]
  }
}
```

Choose the name, color and geometry for your territory, then invoke the example:

```sh
node examples/Territories/update.js TERRITORY_ID payload.json
```

The existing method uses PUT with `territory_id` in the query and the JSON object
as the body.

## Delete a V4 territory

This command deletes the specified territory. Successful deletion returns `true`.

```sh
node examples/Territories/remove.js TERRITORY_ID
```

## Reuse examples and filter V5 results

From a script in this directory, create a configured client. Use these calls
inside an async function:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

const territory = await require("./get")(client, territoryId, {
  includeAddresses: true, includeOrders: false,
})

const territories = await require("./list-v5")(client, {
  lat: 40.5,
  lng: -74.5,
  scheduled_start: "2026-01-01",
  scheduled_end: "2026-01-31",
  search_query: "Depot",
  addresses: true,
  orders: false,
  addresses_count: true,
  orders_count: true,
})
console.log(territories.results)
```

Use either `date` or both `scheduled_start` and `scheduled_end`. A range takes
precedence over `date`. Dates restrict `orders` and `orders_count` only. All
matching territories remain in the list. Empty search text is omitted.

All V5 filters are optional. Supply numeric latitude and longitude together;
date/range/search values are strings. The four address/order flags are booleans
encoded as 1/0. Null or undefined fields are omitted. The API response is returned
unchanged, with matching territories under `results`.

All examples accept a final callback with a client configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, territories) => {
  if (error) return console.error("Territory lookup failed.")
  console.log(territories)
})
```
