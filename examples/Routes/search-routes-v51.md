# Search routes with V5.1 filters

`Routes.searchV51(data, callback)` sends a JSON body to `POST https://wh.route4me.com/modules/api/v5.1/routes`. The configured API key is sent in an `Authorization: Bearer` header. This is the V5.1 filter operation; existing V4 `Routes.search` and `Routes.list` retain their original behavior.

Set these environment variables, then run from the repository root:

```text
node examples/Routes/search-routes-v51.js
```

| Setting | Meaning | Default |
| --- | --- | --- |
| `ROUTE4ME_API_KEY` | Your API key | Required |
| `ROUTE4ME_SCHEDULE_START` | First scheduled date, YYYY-MM-DD | Required |
| `ROUTE4ME_SCHEDULE_END` | Last scheduled date, YYYY-MM-DD | Required |
| `ROUTE4ME_TIMEZONE` | Timezone of those dates | UTC |
| `ROUTE4ME_PAGE` | Page number starting at 1 | 1 |
| `ROUTE4ME_PER_PAGE` | Results per page, from 1 to 500 | 10 |

The example makes one request with `filters.schedule_date: [start, end]`, the selected timezone and descending `route_created_unix` order. It uses no current-date or account-data defaults. Dates are checked as calendar dates and sent unchanged; they are not converted into timestamps. Invalid settings fail before a request. Importing the file sends no request, and its exported async function accepts an environment object.

For other filters, supply a JSON object directly:

```javascript
const { Route4Me } = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

const page = await client.Routes.searchV51({
  filters: { created_date: ["2024-07-23", "2024-07-24"] },
  timezone: "America/New_York",
  order_by: [["route_created_unix", "desc"]],
  page: 1,
  per_page: 20
})
```

The public request model also includes `search_query`; the nested `filters` object supports route-specific criteria such as IDs, dates, route status and execution approval. The SDK requires an object and passes fields through without renaming them or modifying caller-owned input. An empty object is allowed; the API determines the default search and validates field-specific values.

The entire response is returned, including `data`, `links`, `meta`, optional `route_ids` and additional fields when supplied. No pages are followed automatically. Callback clients use `client.Routes.searchV51(data, callback)`; promise clients receive the same response or error. A custom response validator receives a null schema context because the existing legacy route validation context does not describe this response.

The resource uses `baseUrl5`, whose default is `https://wh.route4me.com/modules`, and appends `/api/v5.1/routes`. It does not add another `/modules` segment. CLI errors set a nonzero exit code and print a short message without request details or credentials.

Contract references: [current Java search method](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/RoutingManager.java), [Java search body](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/search/RouteSearch.java), [.NET filter operation](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/RouteManagerV5.cs), [filter fields](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/QueryTypes/V5/RouteFilterParameters.cs), and [response envelope](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/DataTypes/V5/Routes/RouteFilterResponse.cs).

