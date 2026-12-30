# Telematics gateway

`client.Telematics` supports gateway member registration and connection management. It returns the full JSON response in callback or
promise mode. Supply the telematics API token returned by registration separately
from the Route4Me API key used to construct the client.

| Method | HTTP request | Query / body |
| --- | --- | --- |
| `registerMember(memberId)` | GET `/api.v4/telematics/register.php` | `member_id` query |
| `listConnections(apiToken)` | GET `/api.v4/telematics/connections.php` | `api_token` query |
| `getConnection(apiToken, connectionToken)` | GET same path | Both tokens in query |
| `createConnection(data)` | POST `/modules/api/v5.0/telematics/connections` | JSON connection payload |
| `updateConnection(connectionToken, data)` | PUT `/modules/api/v5.0/telematics/connections` | `connection_token` in query and changes in JSON |
| `removeConnection(apiToken, connectionToken)` | DELETE `/api.v4/telematics/connections.php` | Both tokens in query |

Creation requires `vendor_id`, `name` and `vehicle_position_refresh_rate` (60 to 999).
Use `vendor_api_key` for a vendor key. Create and update use the Route4Me key
as a bearer token and need no gateway API token.

All methods accept an optional callback as the final argument. For promises, use
`new Route4Me(apiKey, { promise: true })`. 

The [executable example](telematics.js) runs one selected operation. Set
`ROUTE4ME_API_KEY` and, for list, get and remove, `ROUTE4ME_TELEMATICS_TOKEN`.
Use `ROUTE4ME_CONNECTION_TOKEN` for get/update/remove. Connection writes read
vendor-specific JSON from a file supplied as the final argument.

```text
node examples/Telematics/telematics.js register 123
node examples/Telematics/telematics.js list
node examples/Telematics/telematics.js get
node examples/Telematics/telematics.js create connection.json
node examples/Telematics/telematics.js update connection.json
node examples/Telematics/telematics.js remove
```

Registration and connection writes change gateway state. Importing the example
does not send requests. Responses can contain connection credentials, so the
example reports completion without printing response bodies.

## Synchronize pending vehicle data

The existing `client.VehiclesV5.syncPending(data, callback)` posts a vehicle payload
to `/api/v5.0/vehicles/sync/pending` on the client's configured V5 base URL and
returns the updated vehicle response. With a promise-enabled client:

```javascript
const vehicle = await client.VehiclesV5.syncPending({
  vehicle_id: "YOUR_VEHICLE_ID",
  r4m_telematics_gateway_connection_id: 12,
  r4m_telematics_gateway_vehicle_id: 34,
})
```

Use your own vehicle and gateway IDs. This operation updates vehicle data.
The endpoint and payload follow the public .NET
[vehicle manager](https://github.com/route4me/route4me-net-core/blob/084c583ffa66cc7d9266db81384e578a73caaf8a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/VehicleManagerV5.cs#L935)
and its `VehicleSyncTelematics` constant in `Consts.cs`.
