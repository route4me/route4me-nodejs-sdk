# Location type examples

These examples manage address-book location types. Facility types belong to the
separate `/facilities/types` API.

Each file exports a function that accepts a configured client; importing it sends
no request. After building the SDK, create a script in this directory and set
`ROUTE4ME_API_KEY` in the environment:

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

Use the following examples inside an async function. The production endpoint is
`https://wh.route4me.com/modules/api/v5.0/address-book/locations/types`, with bearer
authentication. Responses, including pagination data, are returned unchanged.

```js
const types = await require("./list")(client, {
  page: 1,
  per_page: 25,
  filters: {
    is_parent_type: true,
    is_child_type: false,
    only_custom_types: true,
    search_query: "Depot",
  },
})
const type = await require("./get")(client, locationTypeId)
```

All list options are optional; null or undefined values are omitted. The three
flags are booleans, encoded in bracketed query parameters such as
`filters[is_child_type]=0`. Page and page size are positive integers. Listing sends
no request body. Use a location type ID returned by the account for ID examples.

Create a location type with a name and both flags. The response contains the created type.

```js
const created = await require("./create")(client, {
  name: "Depot",
  is_parent_type: true,
  is_child_type: false,
})
```

The update example uses PUT and requires `name`, `is_parent_type`, and
`is_child_type`; `description` is optional. Boolean `false` is a valid value.

```js
const updated = await require("./update")(client, locationTypeId, {
  name: "Depot",
  description: "Main depot locations",
  is_parent_type: true,
  is_child_type: false,
})
```

This call deletes the identified location type:

```js
const removed = await require("./remove")(client, locationTypeId)
```

Get, update and delete append `/{locationTypeId}` to the production endpoint.

All examples accept a final callback when the client is configured without
`promise: true`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
require("./list")(callbackClient, (error, types) => {
  if (error) return console.error("Location type lookup failed")
  console.log(types)
})
```
