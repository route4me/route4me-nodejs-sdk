# Facilities examples

Each file exports a function that accepts a configured client. Importing a file
sends no request. After building the SDK, create a script in this directory and
set `ROUTE4ME_API_KEY` in the environment:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Use these examples inside an async function. All requests use bearer
authentication at `https://wh.route4me.com/modules/api/v5.0/facilities`.

```js
const facilities = await require("./list")(client, {
  page: 1, per_page: 25, status: 1, search_query: "Depot",
})
const facility = await require("./get")(client, facilityId)
const types = await require("./list-types")(client)
const type = await require("./get-type")(client, 1)
```

List filters are optional. Null or undefined fields are omitted.
The integer status uses `filters[status][]`. Status values are 1 (active),
2 (archived), and 3 (in review). Search text is a string. API response bodies,
including list pagination, are returned unchanged.

## Create a facility

`Facilities.create(data, callback)` sends `POST /facilities` under the production
V5 base URL and returns the response unchanged. With `promise: true`, omit the
callback and await the returned promise. It uses the configured API key as a
bearer header, without an `api_key` query parameter.

| Field | Create payload |
| --- | --- |
| `facility_alias` | Required string: facility name |
| `address` | Required string: facility address |
| `coordinates` | Required object with numeric `lat` and `lng` |
| `facility_types` | Required array of type assignments |
| `facility_types[].facility_type_id` | Integer facility type ID, obtained from `listTypes` |
| `facility_types[].is_default` | Required boolean for every type. Exactly one must be `true` |
| `status` | Optional integer: 1 active, 2 archived, 3 in review |

The SDK checks that the payload is an object and its four required fields are
present. The API validates field values and account-specific type IDs. The SDK
does not add defaults, coerce values or mutate the supplied payload.

```js
const created = await require("./create")(client, {
  facility_alias: "Main depot",
  address: facilityAddress,
  coordinates: { lat: latitude, lng: longitude },
  facility_types: [{ facility_type_id: facilityTypeId, is_default: true }],
  status: 1,
})
```

This call creates account data; use the returned facility ID for subsequent
lookups or updates. The example performs no automatic cleanup.

The create payload is defined independently in the current
[Java FacilityCreateRequest](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/facilities/FacilityCreateRequest.java)
and [.NET FacilityCreateRequest](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/QueryTypes/V5/Facilities/FacilityCreateRequest.cs).
The [Java FacilityManager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/facilities/FacilityManager.java)
confirms the POST endpoint, required fields and bearer authentication.

## Update and remove facilities

The update example writes to the supplied facility ID using PUT. Supply `facility_alias`,
`address`, `coordinates`, `facility_types` and `status`. Omitting `accountable_person_id`
clears the assignment. Send the current ID again to preserve it.
Coordinates are numeric `{lat, lng}` values. Each type assignment contains an
integer `facility_type_id` and boolean `is_default`.

```js
const updated = await require("./update")(client, facilityId, {
  facility_alias: "Main depot",
  address: facilityAddress,
  coordinates: { lat: latitude, lng: longitude },
  facility_types: [{ facility_type_id: 1, is_default: true }],
  status: 1,
  accountable_person_id: currentAccountablePersonId,
})
```

This call archives the facility (status 2) and returns an empty array.

```js
const deleted = await require("./remove")(client, facilityId)
```

Deletion uses `DELETE /facilities/{facilityId}`, and update uses
`PUT /facilities/{facilityId}` under the production V5 base URL.

All examples also accept a final callback when the client is configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, facilities) => {
  if (error) return console.error("Facility lookup failed")
  console.log(facilities)
})
```
