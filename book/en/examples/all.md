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

Set `ROUTE4ME_API_KEY` and pass one quoted address. The command prints the complete response, including an empty list when there are no matches.

```sh
node examples/Geocoding/forward-geocode-address.js "Los Angeles International Airport, CA"
```

<!-- example-source:forward-geocoding:start -->

```javascript
"use strict"

const run = require("../run-example")

function forwardAddress(client, [address, ...extra]) {
	if (typeof address !== "string" || !address.trim() || extra.length) {
		throw new RangeError("Supply one address. Quote a multiword address.")
	}
	return client.Geocoding.forward(address)
}

if (require.main === module) run(forwardAddress, { failureMessage: "Forward geocoding failed." })
module.exports = forwardAddress
```

<!-- example-source:forward-geocoding:end -->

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

This version passes Bluebird to the SDK and calls the same forward-geocoding operation. Install the repository development dependencies and set `ROUTE4ME_API_KEY` before running it.

```sh
node examples/Route4Me/options-promise-bluebird.js "Los Angeles International Airport, CA"
```

<!-- example-source:bluebird-geocoding:start -->

```javascript
"use strict"

const Bluebird = require("bluebird")
const Route4Me = require("../..")
const run = require("../run-example")
const forwardAddress = require("../Geocoding/forward-geocode-address")
const promiseOptions = { promise: Bluebird }

// Return the SDK's Bluebird promise unchanged.
function runWithBluebird(apiKey, argv) {
	const client = new Route4Me(apiKey, promiseOptions)
	return forwardAddress(client, argv)
}

if (require.main === module) {
	run(forwardAddress, Object.assign({}, promiseOptions, { failureMessage: "Forward geocoding failed." }))
}
module.exports = runWithBluebird
```

<!-- example-source:bluebird-geocoding:end -->

<a name="examplesroutesget-a-route"></a>
# examples/routes/get-a-route
get-a-route.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey)
const routeId = "C896D0DB99C57B483D9F51B97260DCB5"
route4me.Routes.get(routeId, (err, route) => {
	debug("error  ", err)
	debug("result ", route)
	// Expectations about result
	expect(err).is.null
	expect(route).has.property("route_id", "C896D0DB99C57B483D9F51B97260DCB5")
	// TODO: remove `done` call from examples
	done()
})
```

<a name="examplesroutesshare-routes"></a>
# examples/routes/share-routes
share-routes.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey)
const routeId = "3A2DD89E6E1A044B2098AD1313E3138C"
const email = "noreply@route4me.com"
route4me.Routes.share(routeId, email, (err, nothing) => {
	debug("error  ", err)
	debug("result ", nothing)
	// Expectations about result
	expect(err).is.null
	expect(nothing).true
	// TODO: remove `done` call from examples
	done()
})
```

<a name="examplestrackingget-route-tracking-data"></a>
# examples/tracking/get-route-tracking-data
get-route-tracking-data.js.

```js
// const Route4Me = require("route4me-node")
const apiKey   = "11111111111111111111111111111111"
const route4me = new Route4Me(apiKey)
const routeId = "32F63FD03B08A5754CF2D516198FC8BA"
const options = { includeTracking: true }
route4me.Routes.get(routeId, options, (err, route) => {
	debug("error  ", err)
	debug("result ", route)
	// Expectations about result
	expect(err).is.null
	expect(route).is.not.empty
	expect(route).has.property("route_id", "32F63FD03B08A5754CF2D516198FC8BA")
	expect(route).has.property("tracking_history")
		.that.is.an("array")
	// TODO: remove `done` call from examples
	done()
})
```

