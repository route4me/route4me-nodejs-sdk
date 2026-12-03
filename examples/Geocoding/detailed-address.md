# Detailed address matches

`Geocoding.geocodeDetailed(address, callback)` requests detailed matches for
one address. It sends a bodyless GET to `/api/address.php` using the configured
V4 `baseUrl` (default `https://api.route4me.com`). The query contains `address`,
`format=json`, `detailed=true` and the client's `api_key`.

The address must be a nonempty string. It is encoded once as a query value;
its text, including leading and trailing spaces, is preserved. Invalid input
reports `Route4MeValidationError` through the callback or promise rejection
before any request is made.

The method returns the complete decoded response without selecting the first
match, sorting, renaming fields or coercing coordinates. The reference API
returns matches best-first. The SDK preserves that order and an empty array
when returned. It does not impose a new field schema or interpret provider
status objects received with HTTP 200. HTTP and transport failures use the
SDK's existing `Route4MeApiError` behavior.

```javascript
const client = require("route4me-nodejs-sdk")(process.env.ROUTE4ME_API_KEY)
client.Geocoding.geocodeDetailed("100 Main St", (err, matches) => {
  if (err) return console.error("The detailed address lookup failed.")
  console.log(matches)
})
```

For promises, construct the client with `{ promise: true }` and omit the
callback. The [example](detailed-address.js) can be imported without making
a request, or run explicitly with an address:

```sh
node examples/Geocoding/detailed-address.js "100 Main St"
```

Set `ROUTE4ME_API_KEY` in the environment before running it. The example
prints the returned matches; it does not print request URLs or credentials.

Existing `forward`, `reverse` and `batch` methods continue to use
`/api/geocoder.php`. Autocomplete uses `/autocomplete.php` and supplies
suggestions for partially entered text. These methods remain unchanged.

The detailed request and ordering follow
[Java GeocodingManager.geocode](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/geocoding/GeocodingManager.java).
Its [shared manager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/Manager.java)
defines the V4 host and query authentication. The current
[Python Address.get_geocode](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/address.py)
also uses `/api/address.php` and returns its decoded response.
