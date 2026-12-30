# Update route stop status

This standalone example calls the existing
`Routes.routeStopStatus(destinationIds, status)` method. It sends
`POST https://wh.route4me.com/modules/api/v5.0/route-stop-status` with
`destination_ids` and `status` in the JSON body.

After installing dependencies and building the SDK, set these environment
variables before running the script:

| Variable | Required value |
| --- | --- |
| `ROUTE4ME_API_KEY` | Your API key, supplied through the environment |
| `ROUTE4ME_DESTINATION_IDS_JSON` | A nonempty JSON array of numeric destination IDs from your account, such as `[12345,67890]` |
| `ROUTE4ME_STOP_STATUS` | Exactly `Skipped`, `Completed`, `Failed`, or `Empty` |

Use the actual destination IDs and intended status. Running the following command
updates the statuses of those route stops; it supplies no default IDs or status:

```sh
node examples/RouteStopStatus/update-status.js
```

The script validates the settings before sending a request, prints the decoded
response on success, and reports a generic failure with a nonzero exit status.
Credentials and raw provider errors are not printed.

Route stop status is separate from the `/route-status/{routeId}` operations that
set an entire route to states such as `started` or `planned`. This example uses
destination IDs and the four stop-status values above.

Importing the file sends no request. It exports an asynchronous `main(environment)`
function, which the hosted offline regressions exercise using a mocked transport.
