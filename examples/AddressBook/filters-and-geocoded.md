# Address-book filters and geocoded addresses

V4 `AddressBook.search` supports `display` for searches without IDs.
The API ignores display filters when listing contacts by ID. The existing boolean `routed` option takes
precedence over `display` when both are supplied.

```javascript
const { Route4Me } = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

// Inside an async function:
const contacts = await client.AddressBook.search("customer", {
  display: "all",
  offset: 0,
  limit: 20,
  fields: "address_id,address_1",
})
```

After bulk geocoding has completed, save the addresses from its temporary
optimization into the address book. The server saves contacts in the background. Replace
the ID with the actual temporary optimization ID:

```javascript
const saved = await client.AddressBook.saveGeocoded("YOUR_TEMPORARY_OPTIMIZATION_ID")
// true means the server accepted the request. A false success flag rejects the promise.
```

Both operations also support the SDK's default callback mode. The filter names
follow the public Java
[ContactsRequest](https://github.com/route4me/route4me-java-sdk/blob/40e714958b7eddff351ec92de58939f24fb47974/src/main/java/com/route4me/sdk/services/addressbook/ContactsRequest.java).
Saving follows .NET
[SaveGeocodedAddressesToDatabase](https://github.com/route4me/route4me-net-core/blob/084c583ffa66cc7d9266db81384e578a73caaf8a/route4me-csharp-sdk/Route4MeSDKLibrary/Route4MeManager.cs#L5538),
which posts `optimization_problem_id` to `/api/address_book/save_geocoded.php`.
