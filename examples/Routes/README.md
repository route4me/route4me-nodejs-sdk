# Route and destination examples

Set `ROUTE4ME_API_KEY` and run the commands from the repository root. Supply a route ID from your account. For a destination, use the numeric `route_destination_id` on that route.

| Operation | Command |
| --- | --- |
| List the first ten route IDs | `node examples/Routes/list-routes.js` |
| Get an address belonging to a route | `node examples/Routes/get-destination.js ROUTE_ID DESTINATION_ID` |
| Get the address notes | `node examples/Routes/get-destination-notes.js ROUTE_ID DESTINATION_ID` |
| Get the route's tracking history | `node examples/Tracking/get-route-tracking-data.js ROUTE_ID` |
| Get the path from each destination to the next | `node examples/Routes/get-path-points.js ROUTE_ID` |
| Get turn-by-turn directions | `node examples/Routes/get-directions.js ROUTE_ID` |
| Delete the routes you specify | `node examples/Routes/remove-routes.js ROUTE_ID [ANOTHER_ROUTE_ID ...]` |

The list example uses the V4 route list endpoint. The delete example removes the listed routes from your account.
