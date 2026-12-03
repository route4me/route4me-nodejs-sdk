# Tracking history and vehicle locations

These standalone examples use the existing `Tracking.getRouteTrackingHistory` and `VehiclesV5.location` methods. There is no `getHistory` method in this Node SDK. Importing an example makes no request; its exported function accepts an environment object and returns a promise. Set `ROUTE4ME_API_KEY` in your environment before running a command from the repository root.

| Example | Additional settings | Behavior |
| --- | --- | --- |
| `node examples/Tracking/get-history-by-period.js` | `ROUTE4ME_ROUTE_ID`; optional `ROUTE4ME_TIME_PERIOD` (default `today`) | Get route-scoped device history for a named period. |
| `node examples/Tracking/get-history-between-dates.js` | `ROUTE4ME_ROUTE_ID`, `ROUTE4ME_START_DATE`, `ROUTE4ME_END_DATE` | Get route-scoped history between two supplied dates. |
| `node examples/Tracking/get-vehicle-locations.js` | `ROUTE4ME_VEHICLE_IDS`, one ID or a comma-separated list | Get the latest known locations through the V5 vehicle API. |

The named periods are `today`, `yesterday`, `thismonth`, `7days`, `14days`, `30days`, `60days`, `90days`, and `all_time`. Use the bounded-date example for `custom`. Dates can be `YYYY-MM-DD` (interpreted as UTC midnight) or ISO timestamps with an explicit `Z` or UTC offset, for example `2026-12-01T09:00:00Z`. Both bounds are required. The example creates `Date` objects; the existing SDK sends `time_period=custom`, `start_date` and `end_date` as Unix seconds. A date-only end value means the start of that day, not its end.

The history examples intentionally create a dedicated client with `baseUrl: "https://api.route4me.com/api/track"`. The existing method appends `/get_device_location.php`, producing the [documented endpoint and query contract](https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/TrackingHistory_request.json). This is an explicit example configuration: the SDK default still requests `https://api.route4me.com/get_device_location.php`, and equivalence of that path is not assumed. Use a separate default client for unrelated V4 methods. The vehicle example uses the default V5 client and [documented `/vehicles/location` operation](https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/API5/vehicles.json).

Each example makes one SDK call and prints the returned value. It does not create routes, tracking points or vehicles. The existing `get-route-tracking-data.js` example is separate: it calls `Routes.get` and is unchanged here.

The existing history method does not expose the API's `format` parameter. These examples preserve its response handling and do not demonstrate explicit JSON/XML/CSV/TXT format selection. They require two bounds for a custom range: the [public cURL range example](https://github.com/route4me/route4me-curl/blob/c96af7da7f3fbd11b71b84e172c10e32401d619c/Linux/Tracking/get_device_location_history_time_range.sh) also sends both start and end dates and does not establish start-only server behavior. The vehicle example uses V5, without adding a V4 `/api.v4/vehicle_location.php` operation.
