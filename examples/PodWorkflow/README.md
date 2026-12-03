# Proof-of-delivery workflow listing

After installing dependencies and building the SDK, set `ROUTE4ME_API_KEY` in your
environment and run from the repository root:

```sh
node examples/PodWorkflow/list-workflows.js
```

The script retrieves one page of up to 25 workflows using the existing
`PodWorkflow.getPodWorkflows` method and prints the API response. Listing uses
`GET https://wh.route4me.com/modules/api/v5.0/workflows` and changes no workflows.

The same file exports a reusable function. Importing it sends no request. From a
script in this directory, use a configured promise client and optional filters:

```js
const { Route4Me } = require("../../dist")
const listWorkflows = require("./list-workflows")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

// Inside an async function:
const page = await listWorkflows(client, {
  per_page: 25,
  search_query: "Delivery",
  order_by: [["title", "asc"], ["last_updated_timestamp", "desc"]],
})
console.log(page)
```

To retrieve another page, pass the API's `next_page_cursor` as `cursor` in the
options object. Responses are returned unchanged. The existing SDK encodes the
sort pairs as indexed query parameters, and sends no GET body.

Callbacks are supported with a client configured without `promise: true`:

```js
const client = new Route4Me(process.env.ROUTE4ME_API_KEY)
listWorkflows(client, (error, page) => {
  if (error) return console.error("Workflow lookup failed.")
  console.log(page)
})
```

The other full-flow examples in this directory exercise creation, retrieval,
update and deletion. This listing example is independent of those write flows.
