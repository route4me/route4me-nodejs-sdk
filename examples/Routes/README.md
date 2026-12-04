# Route and destination examples

Set `ROUTE4ME_API_KEY` and run the commands from the repository root. Supply a route ID from your account. For a destination, use the numeric `route_destination_id` on that route.

| Operation | Command |
| --- | --- |
| Get the complete route response | `node examples/Routes/get-a-route.js ROUTE_ID` |
| Get the complete route with compressed path points | `node examples/Routes/get-a-route.js ROUTE_ID --compressed` |
| List the first ten route IDs | `node examples/Routes/list-routes.js` |
| Get an address belonging to a route | `node examples/Routes/get-destination.js ROUTE_ID DESTINATION_ID` |
| Get the address notes | `node examples/Routes/get-destination-notes.js ROUTE_ID DESTINATION_ID` |
| Get the route's tracking history | `node examples/Tracking/get-route-tracking-data.js ROUTE_ID` |
| Get the path from each destination to the next | `node examples/Routes/get-path-points.js ROUTE_ID` |
| Get turn-by-turn directions | `node examples/Routes/get-directions.js ROUTE_ID` |
| Delete the routes you specify | `node examples/Routes/remove-routes.js ROUTE_ID [ANOTHER_ROUTE_ID ...]` |

The list example uses the V4 route list endpoint. The delete example removes the listed routes from your account.

`get-a-route.js` waits for the request to finish and prints the full route as JSON.
The ordinary command uses `Routes.get(routeId)` with its default options.
`--compressed` sets both `includeRoutePath` and `compressPathPoints`, sending
`route_path_output=Points` and `compress_path_points=1` to the same V4 GET endpoint.
Both modes preserve the full response, including any encoded `path` or
`path_to_next` strings; the example does not decode or reshape path data.
The flag follows the route ID. Unknown flags and extra arguments are rejected.

Importing the file returns its async operation without running a request. Supply
a client configured with `{ promise: true }` and an argument array, for example
`await getRoute(client, [routeId, "--compressed"])`. The command-line runner reads
`ROUTE4ME_API_KEY`, reports failures and sets a nonzero exit status. Run the mocked
regressions through the normal test suite; this example is not a Mocha test.
