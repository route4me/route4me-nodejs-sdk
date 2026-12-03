# Calculate driving distance

With a promise-enabled SDK client, pass the starting and ending positions to `Geocoding.calculateDistance`.

```javascript
const route4me = require("route4me-nodejs-sdk")
const client = route4me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Geocoding.calculateDistance(
    "{lat:40.70, lng:-74.00}",
    "{lat:40.72, lng:-73.98}"
).then(distance => console.log(distance))
```

The method also accepts a callback as its third argument. It returns the response text so callers can handle either a distance or a service message. The [cURL example](https://github.com/route4me/route4me-curl/blob/c96af7da7f3fbd11b71b84e172c10e32401d619c/Windows/Route/distance_between_addreses.bat) shows the `start` and `end` query parameters.
