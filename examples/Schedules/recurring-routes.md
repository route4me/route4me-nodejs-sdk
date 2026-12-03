# Recurring route examples

After installing dependencies and building the SDK, run one operation at a time:

```sh
node examples/Schedules/recurring-routes.js list-schedules
```

Set `ROUTE4ME_API_KEY` in your environment. The script uses the existing `Schedules` resource and prints the API response. Importing the script does not send a request. Its exported `main(operation, environment)` returns a promise. The two list examples deliberately use the unpaginated endpoints.

All operations use `https://wh.route4me.com/modules/api/v5.0/recurring-routes`. Supply your own existing route and schedule IDs; the sample IDs below are placeholders. The script performs no setup or automatic cleanup. Create, update, replace and delete commands change the selected account's data; `ROUTE4ME_WITH_ROUTES=true` also requests deletion of routes associated with the schedule.

| Command | Existing SDK method | Additional environment inputs |
| --- | --- | --- |
| `delete-schedule` | `deleteSchedule` | `ROUTE4ME_SCHEDULE_ID`; optional `ROUTE4ME_WITH_ROUTES=true` or `false` (default `false`) |
| `list-schedules` | `getSchedules` | None |
| `create-master-route` | `addMasterRoute` | `ROUTE4ME_PAYLOAD_JSON` (master route payload below) |
| `delete-route-schedule-items` | `deleteRouteSchedule` | `ROUTE4ME_ROUTE_ID` |
| `list-route-schedules` | `getRouteSchedules` | None |
| `update-route-schedule` | `updateRouteSchedule` | `ROUTE4ME_ROUTE_ID`, `ROUTE4ME_PAYLOAD_JSON` (route assignment below) |
| `is-scheduled-route-copy` | `isScheduledRouteCopy` | `ROUTE4ME_ROUTE_ID` |
| `get-route-schedule-preview` | `getRouteSchedulePreview` | `ROUTE4ME_ROUTE_ID`, `ROUTE4ME_START_DATE`, `ROUTE4ME_END_DATE`, both `YYYY-MM-DD` |
| `get-schedule` | `getSchedule` | `ROUTE4ME_SCHEDULE_ID` |
| `get-scheduled-route-copies` | `getScheduledRoutesCopies` | `ROUTE4ME_PAYLOAD_JSON` (copy lookup below) |
| `replace-route-schedule` | `replaceRouteSchedule` | `ROUTE4ME_ROUTE_ID`, `ROUTE4ME_PAYLOAD_JSON` (replacement below) |

`delete-route-schedule-items` calls `DELETE /route-schedules/{routeId}/items`. It differs from the plural `deleteRouteSchedules`, which calls `DELETE /route-schedules/{routeId}` in the older `add-delete-schedule.js` integration example. `delete-schedule` calls `/schedules/{scheduleId}` with the SDK's `with_routes` query option.

For a preview in PowerShell:

```powershell
$env:ROUTE4ME_ROUTE_ID = 'YOUR_ROUTE_ID'
$env:ROUTE4ME_START_DATE = '2027-01-01'
$env:ROUTE4ME_END_DATE = '2027-01-31'
node examples/Schedules/recurring-routes.js get-route-schedule-preview
```

For JSON operations, put a JSON object in `ROUTE4ME_PAYLOAD_JSON`. The example forwards the supplied fields without rewriting them. The API validates the account's IDs and recurrence settings. In PowerShell, single quotes around JSON preserve its double quotes:

```powershell
$env:ROUTE4ME_ROUTE_ID = 'YOUR_ROUTE_ID'
$env:ROUTE4ME_PAYLOAD_JSON = '{"schedule_uid":"YOUR_SCHEDULE_ID","member_id":12345,"vehicle_id":"YOUR_VEHICLE_ID"}'
node examples/Schedules/recurring-routes.js update-route-schedule
```

Master route payload for `create-master-route`:

```json
{
  "route_id": "YOUR_ROUTE_ID",
  "route_name": "Recurring deliveries",
  "name": "Weekday deliveries",
  "member_id": 12345,
  "vehicle_id": "YOUR_VEHICLE_ID",
  "schedule_blacklist": [],
  "advance_interval": 1,
  "advance_schedule_interval_days": 0,
  "schedule": "{\"enabled\":true,\"mode\":\"daily\",\"daily\":{\"every\":1},\"from\":\"2027-01-01\"}",
  "timezone": "America/New_York",
  "sync": false
}
```

Replacement payload for `replace-route-schedule` uses the same schedule settings (`name`, `schedule_blacklist`, `advance_interval`, `advance_schedule_interval_days`, `schedule`, `timezone`) plus the desired `schedule_uid`, `member_id` and `vehicle_id`. The route ID is supplied separately through `ROUTE4ME_ROUTE_ID`. A replacement changes the recurrence; `update-route-schedule` changes the route's schedule assignment.

Copy lookup payload for `get-scheduled-route-copies`:

```json
{
  "route_id": "YOUR_MASTER_ROUTE_ID",
  "schedule_id": "YOUR_SCHEDULE_ID",
  "route_date": "2027-01-01"
}
```

Copy lookup uses `schedule_id`, as documented by the Node method and the current Java request model. Route assignment uses `schedule_uid`. The example keeps these distinct.

The endpoint and payload references are the [existing Node Schedules resource](../../src/resources/schedules.js), the [PHP recurring route methods](https://github.com/route4me/route4me-php-sdk/blob/cae844c1b64852447acc6c50fe08b0c09ab909b6/src/Route4Me/V5/RecurringRoutes/Schedules.php), and the current [Java SchedulesManager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/schedules/SchedulesManager.java) and [copy lookup request](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/schedules/GetRouteScheduleCopiesRequest.java).
