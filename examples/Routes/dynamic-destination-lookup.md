# Find insertion possibilities for a new destination

`Routes.lookupForNewDestination(data, callback)` asks which routes can accommodate a destination. It returns the full matched-route array in the server's order, with suggested stop positions and distance/time estimates. It does not insert a destination or change a route.

For a promise-enabled client:

```javascript
const matches = await client.Routes.lookupForNewDestination({
    scheduled_for: "2026-12-04",
    lat: 40.5,
    lng: -74.5,
    insert_mode: "optimal_anywhere",
    recommend_by: "distance",
    lookup_results_limit: 3
})
```

With a callback:

```javascript
client.Routes.lookupForNewDestination({
    route_ids: [routeId],
    lat: 0,
    lng: 0,
    insert_mode: "optimal_after_last_visited"
}, (error, matches) => {
    if (error) return handleError(error)
    console.log(matches)
})
```

`lat` and `lng` must be finite numbers; zero is accepted. Select candidate routes with `scheduled_for` (YYYY-MM-DD) or `route_ids`. Optional insertion modes are `optimal_anywhere`, `optimal_after_last_visited`, `beginning_of_route` and `end_of_route`; ranking uses `distance` or `duration`. Omitted options are left for the API defaults. The SDK adds `route_info_server: "v5"` when that field is absent and preserves other supplied fields.

The current V5 request also supports `max_increase_percent_allowed`, `time_window_start`, `time_window_end`, `time_window_start_2`, `time_window_end_2`, `facility_ids`, `filters` and `query`. Time windows use seconds from midnight. Route IDs, facilities and the schedule date belong in their top-level fields; the API does not accept those selectors or the master-route flag inside `filters`.

The request uses JSON and bearer authentication at `POST https://wh.route4me.com/modules/api/v5.0/routes/lookup-for-new-destination`, respecting the client's `baseUrl5` option. The SDK preserves the caller's object and nested values. It returns all response fields, including an empty array when no routes match.

`lookup-for-new-destination.js` exports the same call for a configured client and is inert when imported. This example covers the synchronous lookup endpoint; the asynchronous job endpoints are separate operations.
