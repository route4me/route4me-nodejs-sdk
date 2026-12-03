# List V5 routes

`Routes.listV5(data, callback)` sends one JSON request to `POST https://wh.route4me.com/modules/api/v5.0/routes/list`. It uses the configured API key in the `Authorization: Bearer` header. The existing `Routes.list` method continues to use the V4 GET endpoint.

Set `ROUTE4ME_API_KEY` in your environment and run from the repository root:

```text
node examples/Routes/list-routes-v5.js
```

The example requests the first ten routes and prints the complete result. Optional environment settings are:

| Setting | Meaning | Default |
| --- | --- | --- |
| `ROUTE4ME_ROUTE_QUERY` | Search text | Empty string |
| `ROUTE4ME_ROUTE_ID` | Specific route ID, sent as `filters.route_id` | Omitted |
| `ROUTE4ME_PAGE` | Page number starting at 1 | 1 |
| `ROUTE4ME_PER_PAGE` | Results per page, from 1 to 500 | 10 |

The example requests `route_id`, `route_name` and `destination_count`. Importing the file sends no request; its exported async function accepts an environment object. Invalid settings fail before a request. Errors produce a nonzero exit code and a short message without request details or credentials.

For application code, pass the API's request fields directly in the body:

```javascript
const { Route4Me } = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

const page = await client.Routes.listV5({
  query: "Morning",
  fields: ["route_id", "route_name", "destination_count"],
  order_by: [["route_created_unix", "desc"]],
  page: 1,
  per_page: 50
})
```

Other request fields supported by the public contract include `search_query`, `filters`, `exclude_ids`, `exist_fields`, `timezone` and `group_by`. All fields are optional; an omitted or null request sends `{}`. The SDK preserves caller-owned objects and forwards fields without renaming them. The API validates field-specific values.

The response is returned unchanged, including `data`, `links` and `meta` when supplied. An empty `data` array and extra response fields are preserved. The method does not follow pagination links automatically. Callback clients can call `client.Routes.listV5(data, callback)` or `client.Routes.listV5(callback)`; promise clients receive the same response or error. A custom response validator receives a null schema context because the existing legacy route validation context does not describe this page envelope.

The configured `baseUrl5` is used; its default already includes `/modules`. The resource appends `/api/v5.0/routes/list`.

Contract references: [current Java implementation](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/RoutingManagerV5.java), [request model](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/RouteListRequest.java), [response envelope](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/search/RouteSearchResult.java), and [.NET route-list method](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/RouteManagerV5.cs).

