# Delete route destinations by ID

`Routes.deleteDestinations(destinationIds, callback?)` removes the supplied
destinations from their routes. It accepts a nonempty array of positive integer
IDs. Use decimal strings for IDs above JavaScript's safe integer range; the SDK
preserves those strings, leading zeros and the supplied order. It rejects empty
items, fractions, unsafe numeric values and comma-separated strings inside the
array before sending any request. The caller's array is not changed.

The method sends one POST to
`/actions/route/delete_route_destination.php?format=json`, on the configured
V4 base URL, with the API key in the query. Its URL-encoded form contains the
singular field `route_destination_id`, holding the IDs separated by commas.
It returns the complete decoded JSON response. The response schema is not
established, so the SDK does not turn it into a boolean or claim that an HTTP
200 proves every requested deletion succeeded. HTTP and transport errors follow
the normal callback or promise error path, with no SDK retry or alternate endpoint.
The Node HTTP transport does not follow redirects. Browser XMLHttpRequest
controls redirects itself, so this setting cannot prevent browser redirects.

This is an additional batch operation. `Routes.unlinkAddress(routeId, addressId)`
continues to use its existing single-destination V4 DELETE endpoint.

The [example module](delete-destinations.js) exports a function accepting an
existing configured client and explicit destination IDs. Importing it makes
no requests. To run it directly, set `ROUTE4ME_API_KEY` and provide only IDs you
intend to delete:

```text
node examples/Routes/delete-destinations.js <destination-id> <another-destination-id>
```

The command performs real deletions when explicitly run with those settings.
It does not create routes, select recent destinations, or retry failed requests.

## Contract discrepancy

The current official [Java method](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/routing/RoutingManager.java)
documents the singular field and reports that the older plural
`route_destination_ids` field returns HTTP 409. Its
[request regression](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/test/java/com/route4me/sdk/services/routing/RoutingManagerTest.java)
asserts URL-encoded data, the singular field and `format=json`.
Older [cURL samples](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/Linux/Route/delete_route_destinations_action.sh)
and the [PHP helper](https://github.com/route4me/route4me-php-sdk/blob/0c49a0a3d9e7a2e4dafb8b2607bfcc97fa61656c/src/Route4Me/Address.php)
use plural multipart data. This method follows the current Java contract and
does not try the conflicting variant. Validation uses offline mocked transport;
no live deletion was performed to verify the endpoint.
