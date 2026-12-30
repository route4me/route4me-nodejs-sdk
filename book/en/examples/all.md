# TOC

   - [examples/geocoding/forward-geocode-address](#examplesgeocodingforward-geocode-address)
   - [examples/notes/add-route-notes](#examplesnotesadd-route-notes)
   - [examples/optimizations/get-an-optimization](#examplesoptimizationsget-an-optimization)
   - [examples/route4me/options-promise-bluebird](#examplesroute4meoptions-promise-bluebird)
   - [examples/routes/get-a-route](#examplesroutesget-a-route)
   - [examples/routes/share-routes](#examplesroutesshare-routes)
   - [examples/tracking/get-route-tracking-data](#examplestrackingget-route-tracking-data)

<a name=""></a>
 
<a name="examplesgeocodingforward-geocode-address"></a>

# examples/geocoding/forward-geocode-address

forward-geocode-address.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey)
const address = "Los Angeles International Airport, CA"
route4me.Geocoding.forward(address, (err, coordinates) => {
	debug("error  ", err)
	debug("result ", coordinates)
	// Expectations about result
	expect(err).is.null
	expect(coordinates).is.not.empty
	expect(coordinates).to.have.length.at.least(1)
	const c = coordinates[0]
	expect(c).has.property("lat", 33.9415889)
	expect(c).has.property("lng", -118.40853)
	expect(c).has.property("original", "Los Angeles International Airport, CA")
	// TODO: remove `done` call from examples
	done()
})
```

<a name="examplesnotesadd-route-notes"></a>
# examples/notes/add-route-notes
<a name="examplesoptimizationsget-an-optimization"></a>
# examples/optimizations/get-an-optimization
get-an-optimization.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey)
const optimizationId = "07372F2CF3814EC6DFFAFE92E22771AA"
route4me.Optimizations.get(optimizationId, (err, optimization) => {
	debug("error  ", err)
	debug("result ", optimization)
	// Expectations about result
	expect(err).is.null
	expect(optimization).has.property("optimization_problem_id", "07372F2CF3814EC6DFFAFE92E22771AA")
	// TODO: remove `done` call from examples
	done()
})
```

<a name="examplesroute4meoptions-promise-bluebird"></a>
# examples/route4me/options-promise-bluebird
options-promise-bluebird.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey, {
	// this option change the behavior of the entire route4me
	// package: instead of callback-usage, all SDK methods will
	// return PROMISE, created by choosen library
	promise: require("bluebird")		// eslint-disable-line global-require, import/no-extraneous-dependencies
})
const address = "Los Angeles International Airport, CA"
return route4me.Geocoding.forward(address)
	.then((coordinates) => {
		debug("result ", coordinates)
		expect(coordinates).is.not.empty
		expect(coordinates).to.have.length.at.least(1)
	})
	.catch((err) => {
		// should never be called!
		expect(err).is.null
		debug("error  ", err)
	})
```

<a name="examplesroutesget-a-route"></a>
# examples/routes/get-a-route

Set `ROUTE4ME_API_KEY` in your environment. From the repository root, run the
[route example](../../../examples/Routes/get-a-route.js) with an existing route ID.

```sh
node examples/Routes/get-a-route.js ROUTE_ID
```

The command prints the complete route. Append `--compressed` to request its
encoded route path as part of the response.

<a name="examplesroutesshare-routes"></a>
# examples/routes/share-routes

The [sharing example](../../../examples/Routes/share-routes.js) shares an existing
route with the email recipient you supply and prints the SDK response. Set
`ROUTE4ME_API_KEY` and run from the repository root.

```sh
node examples/Routes/share-routes.js ROUTE_ID RECIPIENT_EMAIL
```

<a name="examplestrackingget-route-tracking-data"></a>
# examples/tracking/get-route-tracking-data

Set `ROUTE4ME_API_KEY` and run the [tracking example](../../../examples/Tracking/get-route-tracking-data.js)
from the repository root, using an existing route ID.

```sh
node examples/Tracking/get-route-tracking-data.js ROUTE_ID
```

The example calls `Routes.get` with `includeTracking: true` and prints the
returned `tracking_history` array. If the route has no history, it prints `[]`.

