# Add and remove route schedules

Set `ROUTE4ME_API_KEY` and supply the ID of a disposable route. The final
operation removes **all schedule associations on that route**, including any
that existed before the example ran.

```sh
node examples/Schedules/add-delete-schedule.js ROUTE_ID --delete-all-route-schedules
```

The example creates a UTC schedule, attaches it to the route, reads the route
schedule, and removes the route's schedule associations. It prints the four SDK
responses in order as `created`, `attached`, `routeSchedule`, and `removed`.
The schedule definition created by the first request stays in the account.
If a request fails, the example stops at that step. Earlier writes persist.
