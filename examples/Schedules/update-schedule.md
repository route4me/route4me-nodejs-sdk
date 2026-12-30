# Update a recurring schedule

Set `ROUTE4ME_API_KEY` in the environment and supply the ID of the recurring schedule you intend to change. Put its desired settings into `schedule.json`. This example updates schedule settings in UTC with no excluded dates.

```json
{
  "name": "Daily deliveries",
  "schedule_blacklist": [],
  "advance_interval": 1,
  "timezone": "UTC"
}
```

From the repository root, pipe the file into the example. Replace `SCHEDULE_ID` with the actual ID.

```sh
node examples/Schedules/update-schedule.js SCHEDULE_ID < schedule.json
```

In PowerShell, use `Get-Content -Raw schedule.json | node examples/Schedules/update-schedule.js SCHEDULE_ID`. For a new recurrence, use `Schedules.replaceRouteSchedule`. This settings endpoint may ignore daily, weekly or monthly recurrence details.
