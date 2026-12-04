# Route and destination examples

Set `ROUTE4ME_API_KEY` and run the commands from the repository root. Supply a route ID from your account. For a destination, use the numeric `route_destination_id` on that route.

| Operation | Command |
| --- | --- |
| Get the complete route response | `node examples/Routes/get-a-route.js ROUTE_ID` |
| Get the complete route with compressed path points | `node examples/Routes/get-a-route.js ROUTE_ID --compressed` |
| List the first ten routes in a date range | `node examples/Routes/get-routes-from-date-range.js 2024-06-01 2024-06-30` |
| Search routes for a phrase | `node examples/Routes/search-routes-for-text.js "Depot & Main"` |
| List the first ten route IDs | `node examples/Routes/list-routes.js` |
| Get an address belonging to a route | `node examples/Routes/get-destination.js ROUTE_ID DESTINATION_ID` |
| Get the address notes | `node examples/Routes/get-destination-notes.js ROUTE_ID DESTINATION_ID` |
| Get the route's tracking history | `node examples/Tracking/get-route-tracking-data.js ROUTE_ID` |
| Get the path from each destination to the next | `node examples/Routes/get-path-points.js ROUTE_ID` |
| Get turn-by-turn directions | `node examples/Routes/get-directions.js ROUTE_ID` |
| Delete the routes you specify | `node examples/Routes/remove-routes.js ROUTE_ID [ANOTHER_ROUTE_ID ...]` |

The list example uses the V4 route list endpoint. The delete example removes the listed routes from your account.

The date-range example accepts two calendar dates in `YYYY-MM-DD` format and
returns up to ten routes. Quote a multiword search phrase to pass it as one argument.

The single-route example returns the complete route. The optional `--compressed`
flag asks for `route_path_output=Points` and `compress_path_points=1` and preserves
the encoded `path` and `path_to_next` strings in the response.
