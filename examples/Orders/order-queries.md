# Filtering orders, reading changes and listing groups

Each method returns the full JSON reply. The default client accepts a final callback. A client constructed with `{ promise: true }` can use these calls in an async function.

```javascript
const matched = await client.Orders.filter(
    { filter: { scheduled_for_YYMMDD: ["2025-05-01", "2025-05-31"] } },
    { limit: 20, offset: 0 }
)
const changes = await client.Orders.getChanges(lastKnownUnixSeconds, { limit: 100 })
const groups = await client.Orders.getGroups(["2025-05-01", "2025-05-31"], [2, 15, 19], { page: 1, per_page: 20 })
```

`filter` requires a `filter` object and sends `limit` and `offset` in the same JSON body.
`getChanges` requires positive Unix seconds and returns up to 100 changes, newest first. Supply `cursor` and `limit` in the options for subsequent pages.
`getGroups` sends `filters.order_status` and uses bearer authentication. The default page contains up to 20 groups.
