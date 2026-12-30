# Route status examples

These standalone examples call the existing `Routes` methods. They need Node.js
and the repository dependencies, but do not require Mocha or a test runner.
Importing them does not send requests. Each example exports its asynchronous
`main(environment)` function for use with a mocked transport in hosted tests.

Set `ROUTE4ME_API_KEY` in your environment. For single-route operations, also set
`ROUTE4ME_ROUTE_ID` to the route you intend to inspect or change. Keep credentials
out of command arguments and source files.

| Operation | Command from the repository root | Existing SDK method |
| --- | --- | --- |
| Get status | `node examples/RouteStatus/get-status.js` | `Routes.getStatus` |
| Get status history | `node examples/RouteStatus/get-status-history.js` | `Routes.getHistoryStatus` |
| Roll back status | `node examples/RouteStatus/rollback-status.js` | `Routes.rollbackStatus` |
| Update status | `node examples/RouteStatus/update-status.js` | `Routes.updateStatus` |
| Set routes to planned | `node examples/RouteStatus/set-planned-status.js` | `Routes.setPlannedStatus` |

Get and history only retrieve data. Rollback changes the route even though the
API uses GET. Update and planned also change route statuses. Execute only the
command for the intended operation; the examples do not chain these operations.

For history, optionally set `ROUTE4ME_STATUS_HISTORY_JSON` to query fields such
as `{"order_by":"asc","start":1700000000,"end":1700086400}`. Omitting it
retrieves history without those filters.

For update, set `ROUTE4ME_STATUS_JSON` to a JSON object with the intended status,
coordinates, and the event's Unix timestamp in seconds, for example:

```json
{"status":"started","lat":33.9,"lng":-83.3,"event_timestamp":1700000000}
```

Use the actual event time. The API determines which transitions are valid.

For planned, set `ROUTE4ME_ROUTE_IDS_JSON` to a nonempty JSON array of route IDs,
such as `["YOUR_FIRST_ROUTE_ID","YOUR_SECOND_ROUTE_ID"]`. This command uses
that array instead of `ROUTE4ME_ROUTE_ID`.

The examples display the decoded response. Failures produce a generic message
and a nonzero exit status without printing the API key or raw provider errors.

## Existing operation coverage

The methods above already existed in [the Node.js Routes resource](https://github.com/route4me/route4me-nodejs-sdk/blob/c36b7e77a67168ad5d75a146567631833bcef875/src/resources/routes.js#L646).
They use the `/modules/api/v5.0/route-status` API. The route ID belongs in the
path for get, history, rollback and update; planned takes `route_ids` in JSON.

The current [Python route-status resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/route_status.py)
and [.NET manager](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/RouteStatusManagerV5.cs)
confirm these operation mappings. Python's `set_route_status` and .NET's
`UpdateRouteStatus` are the same operation, represented by `Routes.updateStatus`.
