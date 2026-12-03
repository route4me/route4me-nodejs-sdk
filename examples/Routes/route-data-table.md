# Route data table

Read the table configuration to see which fields support filtering and sorting. Use the fallback configuration when working with the fallback table.

```js
const route4me = require("route4me-nodejs-sdk")
const client = route4me(process.env.ROUTE4ME_API_KEY, { promise: true })

async function readPage() {
    const config = await client.Routes.getDataTableConfig()
    const page = await client.Routes.getDataTable({ page: 1, per_page: 10 })
    return { config, page }
}
```

`getDataTable` accepts optional V5 table query fields and returns the complete server response. To read the fallback configuration, call `client.Routes.getFallbackDataTableConfig()`. All three methods also accept callbacks.
