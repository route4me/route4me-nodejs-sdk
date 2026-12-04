# Telematics gateway

`client.Telematics` supports gateway member registration, connection management
and vendor connection metadata. It returns the full JSON response in callback or
promise mode. Supply the telematics API token returned by registration separately
from the Route4Me API key used to construct the client.

| Method | HTTP request | Query / body |
| --- | --- | --- |
| `registerMember(memberId)` | GET `/api.v4/telematics/register.php` | `member_id` query |
| `listConnections(apiToken)` | GET `/api.v4/telematics/connections.php` | `api_token` query |
| `getConnection(apiToken, connectionToken)` | GET same path | Both tokens in query |
| `createConnection(apiToken, data)` | POST same path | API token in query; JSON connection payload |
| `updateConnection(apiToken, connectionToken, data)` | PUT same path | Both tokens in query; JSON connection payload |
| `removeConnection(apiToken, connectionToken)` | DELETE same path | Both tokens in query |
| `getVendorsInfo(apiToken)` | GET `/api.v4/telematics/vendors.php` | `api_token` query |

All methods accept an optional callback as the final argument. For promises, use
`new Route4Me(apiKey, { promise: true })`. The gateway vendor metadata operation
is separate from the public vendor catalog at `telematics.route4me.com`.

The [executable example](telematics.js) runs one selected operation. Set
`ROUTE4ME_API_KEY` and, except for registration, `ROUTE4ME_TELEMATICS_TOKEN`.
Use `ROUTE4ME_CONNECTION_TOKEN` for get/update/remove. Connection writes read
vendor-specific JSON from a file supplied as the final argument.

```text
node examples/Telematics/telematics.js register 123
node examples/Telematics/telematics.js list
node examples/Telematics/telematics.js get
node examples/Telematics/telematics.js create connection.json
node examples/Telematics/telematics.js update connection.json
node examples/Telematics/telematics.js remove
node examples/Telematics/telematics.js vendors
```

Registration and connection writes change gateway state. Importing the example
does not send requests. Responses can contain connection credentials, so the
example reports completion without printing response bodies.

The request contracts follow the public
[Java telematics manager](https://github.com/route4me/route4me-java-sdk/blob/40e714958b7eddff351ec92de58939f24fb47974/src/main/java/com/route4me/sdk/services/telematics/TelematicsManager.java)
and [Python telematics resource](https://github.com/route4me/route4me-python-sdk/blob/ba72e2f1bc3a0e63f921b3ab6212cccac027b6fc/route4me/telematics.py).

## List V5 connections

`client.Telematics.listConnectionsV5(options, callback)` sends a bodyless GET to
`/api/v5.0/telematics/connections` under the configured `baseUrl5` (by default,
`https://wh.route4me.com/modules`). It authenticates using the client's Route4Me
API key in the `api_key` query parameter. No separate telematics API token is
required. The existing V4 `listConnections(apiToken, callback)` remains available.

The optional filters are `connection_token` (string), `page` (integer >= 1) and
`per_page` (integer from 1 to 100). Values are encoded as query parameters without
modifying the supplied options. Omitting pagination leaves it to the API; the SDK
makes one request and does not fetch subsequent pages. The full decoded response
is returned, including an empty array. A connection-token filter still returns
the API's collection, rather than extracting its first entry.

```javascript
const connections = await client.Telematics.listConnectionsV5({ page: 1, per_page: 20 })
client.Telematics.listConnectionsV5({ connection_token: "YOUR_CONNECTION_TOKEN" }, callback)
client.Telematics.listConnectionsV5(callback)
```

Use a promise-enabled client for the first line and a callback client for the
other calls. The [runnable example](list-connections-v5.js) requires
`ROUTE4ME_API_KEY`; optional `ROUTE4ME_CONNECTION_TOKEN`, `ROUTE4ME_PAGE` and
`ROUTE4ME_PER_PAGE` set those filters:

```text
node examples/Telematics/list-connections-v5.js
```

Importing the example sends no requests. It can also be called with a supplied
promise-enabled client and options. Connection responses can contain vendor
credentials, so the command reports completion without printing the response.

This operation follows the current official
[List Telematics Connections reference](https://integrate.route4me.com/reference/list-telematics-connections)
and the production [cURL example](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/API_5/Linux/Telematics/get_connections.sh).
It lists connection accounts; it does not retrieve their vehicles or use the
historical SwaggerHub staging endpoint.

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
