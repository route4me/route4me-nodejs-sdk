# Current telematics vendor catalog

`TelematicsVendorsV5` uses the current V5 catalog on `wh.route4me.com`. The SDK sends
your Route4Me API key as an `Authorization: Bearer` header for these calls.
The API key is not included in their query parameters.

After building the SDK, place the following setup in a JavaScript file in this
directory. Set `ROUTE4ME_API_KEY` in your environment and use the examples inside
an async function.

```js
const { Route4Me } = require("../../dist")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

## List and filter vendors

The list response includes the vendors under `data`. Filters are optional;
fields set to `null` or `undefined` are omitted. Unknown filter fields are ignored.

```js
const catalog = await client.TelematicsVendorsV5.list()
console.log(catalog.data)

const matches = await client.TelematicsVendorsV5.list({
  search: "fleet",
  country: "US",
  feature: "satellite",
  features: ["gps", "engine hours"],
  size: "global",
  is_integrated: true,
  display_hidden: false,
  page: 1,
  per_page: 50,
})
console.log(matches.data)
```

`is_integrated` and `display_hidden` take JavaScript booleans, including `false`.
`features` takes an array of strings. `page` must be a positive integer and
`per_page` must be an integer from 1 to 500. Invalid filters are reported through
the callback or rejected promise before a request is made.

## Search by name or filters

```js
const byName = await client.TelematicsVendorsV5.search("fleet")
const integrated = await client.TelematicsVendorsV5.search({ is_integrated: true })
console.log(byName.data, integrated.data)
```

## Retrieve one vendor

Use an ID from the catalog to retrieve a vendor's credential requirements and
supported entities. This response is the vendor object itself.

```js
const vendor = await client.TelematicsVendorsV5.get(55)
console.log(vendor.title, vendor.credentials)
```

All methods also accept callbacks with a client created without `{ promise: true }`:

```js
const callbackClient = new Route4Me(process.env.ROUTE4ME_API_KEY)
callbackClient.TelematicsVendorsV5.list({ country: "GB" }, (error, catalog) => {
  if (error) {
    console.error("Vendor lookup failed.")
    return
  }
  console.log(catalog.data)
})
```

## Legacy services

The old `telematics.route4me.com/api/vendors.php` host is retired. These methods
use the V5 replacement; they do not call that host or the separate retired
`oa.route4me.com/api/v1/vendors` service. There is no dedicated comparison method:
no current comparison endpoint has been confirmed. Account connections and their
gateway vendor metadata are separate operations from this catalog.

The request fields and retirement information follow the
[current Java SDK's telematics contracts](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/telematics/TelematicsManager.java)
and its [retired-host notes](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/CHANGELOG.md).
