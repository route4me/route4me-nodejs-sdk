# Vehicle examples

Install dependencies and build the SDK before running these examples. Set
`ROUTE4ME_API_KEY` in your environment, then run the file for the desired operation:

```sh
node examples/Vehicles/list.js
```

Each script exports `main(environment = process.env)`, returns a promise and
prints the complete response when run directly. Importing a script sends no
request. Each invocation performs one operation, without creating prerequisite
vehicles, polling jobs or performing automatic cleanup. Supply your own vehicle,
member, gateway and job IDs. Create, update, delete, assign, execute, bulk and
sync commands change account data.

The scripts use the existing `VehiclesV5` methods at
`https://wh.route4me.com/modules/api/v5.0/vehicles` and their existing API-key
authentication. The deprecated `Vehicles.list` method is historical V4 access;
its current service availability has not been verified, so no new V4 example is
provided here. Vehicle profile and capacity profile CRUD are separate resources,
covered by their own examples, not the vehicle commands below.

| File | SDK method | Additional environment inputs |
| --- | --- | --- |
| `list.js` | `list` | Optional `ROUTE4ME_OPTIONS_JSON` |
| `create.js` | `create` | `ROUTE4ME_PAYLOAD_JSON`: vehicle object |
| `delete.js` | `delete` | `ROUTE4ME_VEHICLE_ID` |
| `get.js` | `get` | `ROUTE4ME_VEHICLE_ID` |
| `update.js` | `update` | `ROUTE4ME_VEHICLE_ID`, `ROUTE4ME_PAYLOAD_JSON`: changed fields |
| `get-track.js` | `getTrack` | `ROUTE4ME_VEHICLE_ID`; optional `ROUTE4ME_OPTIONS_JSON` with `start` and `end` |
| `search.js` | `search` | `ROUTE4ME_PAYLOAD_JSON`: `vehicle_ids`, `lat`, `lng` |
| `assign.js` | `assign` | `ROUTE4ME_PAYLOAD_JSON`: assignment object below |
| `bulk-activate.js` | `bulkActivate` | `ROUTE4ME_VEHICLE_IDS_JSON` |
| `bulk-deactivate.js` | `bulkDeactivate` | `ROUTE4ME_VEHICLE_IDS_JSON` |
| `bulk-delete.js` | `bulkDelete` | `ROUTE4ME_VEHICLE_IDS_JSON` |
| `bulk-restore.js` | `bulkRestore` | `ROUTE4ME_VEHICLE_IDS_JSON` |
| `bulk-update.js` | `bulkUpdate` | `ROUTE4ME_VEHICLES_JSON`: array of vehicle objects with `vehicle_id` |
| `execute.js` | `execute` | `ROUTE4ME_PAYLOAD_JSON`: `vehicle_id`, `lat`, `lng` |
| `list-paginated.js` | `getVehiclesPaginated` | Optional `ROUTE4ME_OPTIONS_JSON` |
| `job-result.js` | `jobTrackerResult` | `ROUTE4ME_JOB_ID` |
| `job-status.js` | `jobTrackerStatus` | `ROUTE4ME_JOB_ID` |
| `get-profile-by-license.js` | `getVehicleProfileByLicense` | `ROUTE4ME_LICENSE_PLATE` |
| `sync-pending.js` | `syncPending` | `ROUTE4ME_PAYLOAD_JSON`: pending telematics vehicle below |

JSON is parsed as supplied, retaining numbers, booleans and arrays. The scripts
reject missing IDs, malformed JSON and invalid top-level shapes before sending
requests. The API validates payload fields and account permissions.

## Listing, tracking and lookups

The plain list uses `GET /vehicles`; the paginated list uses
`GET /vehicles/paginate`. For pagination, supply a positive `page` and `per_page`.
The paginated endpoint also accepts `show` (`active`, `pending`, `deleted`, `all`),
`search_query` and `order_by` pairs. In PowerShell:

```powershell
$env:ROUTE4ME_OPTIONS_JSON = '{"page":1,"per_page":25,"show":"active","order_by":[["vehicle_alias","asc"]]}'
node examples/Vehicles/list-paginated.js
```

Clear or replace `ROUTE4ME_OPTIONS_JSON` when changing operations. To retrieve a
track, `get-track.js` uses `GET /vehicles/{vehicleId}/track`; for example:

```powershell
$env:ROUTE4ME_VEHICLE_ID = 'YOUR_VEHICLE_ID'
$env:ROUTE4ME_OPTIONS_JSON = '{"start":"2027-01-01","end":"2027-01-02"}'
node examples/Vehicles/get-track.js
```

`get.js`, `delete.js` and `update.js` select `/vehicles/{vehicleId}` with GET,
DELETE and PATCH respectively. The license example uses GET `/vehicles/license`
with `vehicle_license_plate`; despite the existing method name, this is a
vehicle lookup by plate, not vehicle-profile CRUD.

## Vehicle and assignment payloads

Example create payload:

```json
{"vehicle_alias":"Delivery van","fuel_type":"diesel","vehicle_license_plate":"DEMO123","vehicle_type_id":"van"}
```

For an update, set `ROUTE4ME_VEHICLE_ID` separately and supply only the changes,
such as `{"vehicle_alias":"Renamed van","is_operational":false}`.

Search uses POST `/vehicles/search`, with an array of IDs and a reference
position: `{"vehicle_ids":["YOUR_VEHICLE_ID"],"lat":40.7,"lng":-73.9}`.
Execution uses POST `/vehicles/execute` with **singular** `vehicle_id`:
`{"vehicle_id":"YOUR_VEHICLE_ID","lat":40.7,"lng":-73.9}`. This requests execution
of a vehicle order at that position, not an arbitrary action command.

Temporary assignment uses POST `/vehicles/assign`. Supply the vehicle ID, member
ID and an expiry as a Unix timestamp in seconds; optional `force-assignment` and
`accepting_new_tasks` are booleans. For example:

```powershell
$env:ROUTE4ME_PAYLOAD_JSON = '{"vehicle_id":"YOUR_VEHICLE_ID","assigned_member_id":12345,"expires_at":1893456000,"force-assignment":false}'
node examples/Vehicles/assign.js
```

Choose a real member and an appropriate expiry. This command demonstrates member
assignment; it does not implement a separate assignment-to-route operation.

## Bulk operations and jobs

The four ID-based bulk scripts require a nonempty array of explicit vehicle IDs:

```powershell
$env:ROUTE4ME_VEHICLE_IDS_JSON = '["YOUR_FIRST_VEHICLE_ID","YOUR_SECOND_VEHICLE_ID"]'
node examples/Vehicles/bulk-activate.js
```

The existing Node methods send those IDs as indexed query parameters on POST
requests to `/vehicles/bulk/activate`, `/deactivate`, `/delete` and `/restore`.
This matches the current cURL examples. Bulk update instead accepts an array of
objects through `ROUTE4ME_VEHICLES_JSON`, such as
`[{"vehicle_id":"YOUR_VEHICLE_ID","vehicle_alias":"Updated van"}]`, and sends
the JSON body `{"vehicles":[...]}` to POST `/vehicles/bulk/update`.

These requests start asynchronous work. The scripts print the returned body;
the SDK methods do not expose job metadata supplied only in response headers.
To inspect a known job, set `ROUTE4ME_JOB_ID` and run `job-status.js` or
`job-result.js`. They issue one GET to `/vehicles/job-tracker/status/{jobId}` or
`/vehicles/job-tracker/result/{jobId}`. A result request may fail while the job is
still processing; the example reports failure without automatically retrying.

## Pending telematics vehicle

`sync-pending.js` calls POST `/vehicles/sync/pending`. Identify the pending vehicle
using its alias and gateway connection/vehicle IDs:

```json
{"vehicle_alias":"Telematics van","r4m_telematics_gateway_connection_id":123,"r4m_telematics_gateway_vehicle_id":456}
```

Set that object in `ROUTE4ME_PAYLOAD_JSON` before running the script. This extends
the telematics documentation's synchronization snippet with a runnable command;
it does not create a gateway connection.

## Request references

The examples follow the [existing Node methods](../../src/resources/vehicles-v5.js),
the current [Java V5 manager and request models](https://github.com/route4me/route4me-java-sdk/tree/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/vehicles)
and the current [cURL vehicle examples](https://github.com/route4me/route4me-curl/tree/a7549669c67f395fe2a4d91487de74d88705ba8d/API_5/Linux/Vehicles).
They exercise the existing Node contract and do not change SDK endpoints,
authentication or response handling.
