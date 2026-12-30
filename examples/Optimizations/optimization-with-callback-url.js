"use strict"

const { URL } = require("url")
const run = require("../run-example")

// Set ROUTE4ME_API_KEY and ROUTE4ME_OPTIMIZATION_CALLBACK_URL before running this file.
// Creates an optimization. The service will POST the outcome to your callback endpoint.
async function createWithCallback(client, args = [], env = process.env) {
	if (args.length) throw new RangeError("This example takes no arguments.")

	const callbackUrl = env.ROUTE4ME_OPTIMIZATION_CALLBACK_URL
	const invalidUrl = "Set ROUTE4ME_OPTIMIZATION_CALLBACK_URL to an absolute HTTP or HTTPS endpoint without embedded credentials."
	let endpoint
	try {
		endpoint = new URL(callbackUrl)
	} catch (error) {
		throw new RangeError(invalidUrl)
	}
	if (!["http:", "https:"].includes(endpoint.protocol) || endpoint.username || endpoint.password) {
		throw new RangeError(invalidUrl)
	}

	return client.Optimizations.create({
		addresses: [
			{
				lng: -85.786514, lat: 38.202496, is_depot: false, time: 300, sequence_no: 1,
				address: "1407 MCCOY, Louisville, KY, 40215",
			},
			{
				lng: -85.774864, lat: 38.178844, is_depot: false, time: 300, sequence_no: 2,
				address: "4805 BELLEVUE AVE, Louisville, KY, 40215",
			},
		],
		parameters: {
			lock_last: false,
			travel_mode: "Driving",
			optimize: "Distance",
			algorithm_type: 3,
			route_time: 21600,
			route_max_duration: 128000,
			metric: 4,
			vehicle_capacity: 160,
			vehicle_max_distance_mi: 1000000,
		},
	}, { optimized_callback_url: endpoint.href })
}

if (require.main === module) run(createWithCallback, { failureMessage: "Creating the optimization failed." })
module.exports = createWithCallback
