# Optimization operations

After building the SDK, place these snippets in a JavaScript file in this directory.
Use your own optimization, order, and destination IDs. The write examples change the
specified optimization. Set `ROUTE4ME_API_KEY` in your environment before running a snippet.

```js
const { Route4Me } = require("../../dist")

const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
```

The examples below use `await` inside an async function. Each SDK method also accepts
an optional callback when the client is created without `{ promise: true }`.

## Find a generated route ID

`get` returns the complete optimization, including all generated routes. Use
`wait_for_final_state: 1` to request the final state before inspecting those routes.
An optimization can produce multiple routes, or none; select the route your application needs.
The SDK's normal request timeout still applies while waiting.

```js
const optimization = await client.Optimizations.get(optimizationId, { wait_for_final_state: 1 })
const firstRouteId = optimization.routes && optimization.routes.length
  ? optimization.routes[0].route_id
  : null
console.log(firstRouteId)
```

## Retrieve a hybrid optimization

```js
const optimization = await client.Optimizations.getHybrid({
  target_date_string: "2026-12-03",
  timezone_offset_minutes: 0,
})
console.log(optimization)
```

## Add an existing order to an optimization

The existing `linkAddress` method accepts address records containing an `order_id`.
Include the order's address details and pass `true` to reoptimize after linking it.

```js
const result = await client.Optimizations.linkAddress(optimizationId, [{
  order_id: orderId,
  address: "273 Canal St, New York, NY 10013, USA",
  lat: 40.7191558,
  lng: -74.0011966,
}], true)
console.log(result)
```

## Predict optimization time

`predictTime` posts the same parameters and addresses used to create an optimization
to `/api.v4/predict-optimization-time.php`. It returns the API's prediction response
without converting its values.

```js
const prediction = await client.Optimizations.predictTime({
  parameters: {
    algorithm_type: 1,
    device_type: "web",
    distance_unit: "mi",
    optimize: "Distance",
    travel_mode: "Driving",
  },
  addresses: [
    { lat: 38.141598, lng: -85.793846, is_depot: true, time: 0 },
    { lat: 38.202496, lng: -85.786514, time: 300 },
  ],
})
console.log(prediction["time-prediction"])
```

## Update one optimization destination

The destination ID is the API's `route_destination_id`. `updateDestination` returns
the complete updated optimization, so callers can inspect the destination in its
`addresses` array if needed.

```js
const optimization = await client.Optimizations.updateDestination(optimizationId, destinationId, {
  first_name: "Updated",
  last_name: "Contact",
})
console.log(optimization.addresses)
```

The SDK allows 5 seconds for a response to start and 10 seconds overall,
including for `linkAddress(..., true)`. After a timeout the server may still
finish. Poll by ID before retrying a write. Pass a function that checks for
the expected change in the returned optimization.

```js
async function waitForChange(optimizationId, hasChanged) {
  for (let attempt = 0; attempt < 10; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    const current = await client.Optimizations.get(optimizationId)
    if (hasChanged(current)) return current
  }
  throw new Error("Optimization change still unconfirmed")
}
```
