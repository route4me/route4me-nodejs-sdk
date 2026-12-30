# Route examples

Set `ROUTE4ME_API_KEY` in your environment and run these commands from the repository root.

| Example | Command | Effect |
| --- | --- | --- |
| Single-driver round trip | `node examples/RouteExamples/single-driver-round-trip.js` | Creates an optimization using the sample stops. |
| Seven stops for a member | `node examples/RouteExamples/single-driver-route-7-stops.js MEMBER_ID` | Creates an optimization for the member you specify. Replace `MEMBER_ID` with a numeric ID from your account. |
| Schedule calendar | `node examples/RouteExamples/get-schedule-calendar.js 2026-12-01 2026-12-07 -300` | Reads the calendar for the supplied date range and timezone offset in minutes. |

The route creation examples that export a function in this directory also run directly by filename. They send the stops and routing parameters shown in their source and print the SDK response when the request finishes. Running one with an API key creates an optimization in that account.

For dated examples, `route_date` is midnight UTC in Unix seconds. `route_time` is the separate start offset in seconds. The 300-stop sample uses today's UTC date, the other dated samples use tomorrow, and the pickup/dropoff sample omits the date and time.
