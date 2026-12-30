# Location queries and exports

`Locations` exposes the V5 address-book location API. Methods accept the JSON
request object and an optional callback; with `{ promise: true }` they return
a promise instead. Query methods return the complete decoded response so data,
configuration and pagination metadata remain available.

All seven operations use POST under
`https://wh.route4me.com/modules/api/v5.0/address-book/locations`, or the configured
`baseUrl5`, with Bearer authentication.

| Method | Path suffix | Purpose |
| --- | --- | --- |
| `listCombined(options, callback)` | `/list/combined` | Locations with column configuration |
| `list(options, callback)` | `/list` | Locations with pagination metadata |
| `getClustering(options, callback)` | `/clustering` | Map clusters |
| `getHeatmap(options, callback)` | `/heatmap` | Heatmap points |
| `getTerritories(options, callback)` | `/territories` | Territories and location counts |
| `getExportColumns(options, callback)` | `/export/columns` | Available export fields |
| `export(options, callback)` | `/export` | Start a background export |

Common request fields include `filters`, `order_by`, `page`, `per_page`,
`group_by`, and `selected_fields`. Filters can include `search_query`,
`address_id`, `is_depot`, `bounding_box`, and `selected_areas`. The JSON fields
and arrays are sent unchanged; filtering and validation are handled by the API.

Clustering also accepts `clustering: { zoom: 10 }` and `with_clusters`.
Heatmaps accept `zoom`. Territory results accept `territories_page`,
`territories_per_page`, `territories_search_query`, and `territories_order_by`.
Export columns accept `address_ids` and `excluded_ids`; exports also accept
`columns`, `filename`, `format`, and `tz`.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Locations.list({ filters: { search_query: "Main Street" }, page: 1, per_page: 10 })
  .then(response => console.log(response))
  .catch(() => console.error("Unable to retrieve locations"))
```

`export` returns `{ data, status, jobId, location }`: the decoded response body,
HTTP status, `X-Job-Id`, and `Location` headers. A typical `202 Accepted` response
has no body and a `Location` pointing to export status. `jobId` is an empty string
if its header is absent; `location` is an empty string if its header is absent.
The method starts the job and preserves those headers. It does not poll,
download a file, or follow the status link automatically.

For the runnable examples, set `ROUTE4ME_API_KEY` and explicitly set
`ROUTE4ME_LOCATIONS_JSON` to the intended JSON payload (use `{}` for an unfiltered
query). Run one command from the repository root:

```text
node examples/Locations/locations.js combined
node examples/Locations/locations.js list
node examples/Locations/locations.js clustering
node examples/Locations/locations.js heatmap
node examples/Locations/locations.js territories
node examples/Locations/locations.js columns
node examples/Locations/locations.js export
```

The export command starts a background job. Importing the example sends no
requests. API keys come from the environment and errors omit raw provider text.

These location operations are separate from the existing `AddressBookV5`
`/address-book/addresses` operations and `AddressBookGroups` group operations.
They do not replace those methods or change their request shapes.

## Contract references

The current [.NET location manager](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/LocationManagerV5.cs)
and [endpoint constants](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Consts.cs)
define the seven POST paths above. The wrapper methods in
[Route4MeManagerV5](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Route4MeManagerV5.cs)
delegate to those same POST operations, rather than introducing GET variants.
The current [Java location manager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/locations/LocationManager.java)
documents Bearer authentication and the empty `202` export response with a
tracking header. [Python's location resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/locations.py)
documents the request fields and response structures.
