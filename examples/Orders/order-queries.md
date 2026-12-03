# Filtering orders, reading changes and listing groups

Each method returns the full JSON reply. The default client accepts a final callback. A client constructed with `{ promise: true }` can use these calls in an async function.

```javascript
const matched = await client.Orders.filter(
    { filter: { scheduled_for_YYMMDD: ["2025-05-01", "2025-05-31"] } },
    { limit: 20, offset: 0 }
)
const changes = await client.Orders.getChanges(lastKnownUnixSeconds)
const groups = await client.Orders.getGroups(["2025-05-01", "2025-05-31"], statuses)
```

`filter` sends the JSON criteria to the V4 order endpoint. `getChanges` sends the optional Unix timestamp to `/api.v4/orders/changes.php`. `getGroups` uses bearer authentication on the V5 order aggregation endpoint.

## Assign an optimization profile to a group

Use an existing group ID from `getGroups` and an existing optimization profile ID. The following call changes the group's profile:

```javascript
const reply = await client.Orders.assignOptimizationProfile(groupId, optimizationProfileId)
console.log(reply.status)
```

Both IDs must be non-empty strings. The SDK sends a JSON object containing `group_id` and `optimization_profile_id` to `POST https://wh.route4me.com/modules/api/v5.0/orders/aggregation/assign-optimization-profile`. It uses the configured `baseUrl5` and sends the API key in a bearer header, with no `api_key` query parameter. The callback or promise receives the full JSON reply, including a false `status` and any additional response fields.

After building the SDK, set `ROUTE4ME_API_KEY` in your environment and run the example with IDs belonging to a test account:

```text
node examples/Orders/assign-optimization-profile.js GROUP_ID PROFILE_ID
```

Importing the example does not make a request. It also exports a function accepting `(client, groupId, profileId, callback)` for use with either client mode.
