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
