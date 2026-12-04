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
| Set explicit destination positions | `node examples/Routes/resequence-route.js ROUTE_ID DESTINATION_ID:POSITION [ANOTHER_ID:POSITION ...]` |
| Optimize the destination sequence with a criterion | `node examples/Routes/optimize-route.js ROUTE_ID Distance` |
| Run the same criterion-based optimization through the legacy filename | `node examples/Routes/resequence-reoptimize-route.js ROUTE_ID Distance` |
| Reoptimize a route | `node examples/Routes/route-reoptimization.js ROUTE_ID` |
| Reoptimize the remaining stops | `node examples/Routes/route-reoptimization-remainig-stop.js ROUTE_ID` |
| Rename a route | `node examples/Routes/update-a-route.js ROUTE_ID '{"route_name":"Afternoon deliveries"}'` |
| Delete the routes you specify | `node examples/Routes/remove-routes.js ROUTE_ID [ANOTHER_ROUTE_ID ...]` |

The list example uses the V4 route list endpoint. The delete example removes the listed routes from your account.

The date-range example accepts two calendar dates in `YYYY-MM-DD` format and
returns up to ten routes. Quote a multiword search phrase to pass it as one argument.

The single-route example returns the complete route. The optional `--compressed`
flag asks for `route_path_output=Points` and `compress_path_points=1` and preserves
the encoded `path` and `path_to_next` strings in the response.

The resequencing and optimization commands change the selected route. Supply your
own route and destination IDs and the intended positions; these examples do not
create a sample route or select destinations for you. Positions start at 1.
Resequencing requires explicit `DESTINATION_ID:POSITION` pairs and rejects invalid
numbers, duplicate destination IDs and duplicate positions before sending a request.
It sends the supplied assignments without requiring them to form a complete route.

Both criterion-based filenames call `Routes.optimize` and require one of the
SDK's case-sensitive criteria: `Distance`, `Time`, `TimeWithTraffic`, or
`NoneOptimize`. Their successful result is the SDK's boolean `true`, not a route
object. Ordinary reoptimization sends `reoptimize=true`; remaining-stop
reoptimization also sends `remaining=true`. The latter keeps the existing
`reoptimizationRemainigStop` method and filename spelling. Resequencing and both
reoptimization commands return the complete SDK route response. Each command
waits for completion and reports failures through the shared runner.

The update command changes the route you specify. Pass a JSON object containing only the route parameters you want to change.
