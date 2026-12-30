"use strict"

const run = require("../run-example")
const { requireJsonObject } = require("../Orders/order-example")

// Usage: node examples/Optimizations/re-optimization.js OPTIMIZATION_ID "$ADDRESS_UPDATE_JSON"
// Supply the address update body for an existing optimization. This changes the
// optimization and requests reoptimization using those addresses.
async function reoptimize(client, [id, json, ...extra] = []) {
	if (typeof id !== "string" || !id.trim() || !json || extra.length) {
		throw new RangeError("Supply one existing optimization ID and an address update JSON object.")
	}
	const data = requireJsonObject(json)
	if (!Array.isArray(data.addresses) || !data.addresses.length || data.addresses.some(address =>
		!address || typeof address !== "object" || Array.isArray(address) || !Object.keys(address).length
	)) {
		throw new RangeError("Supply a nonempty addresses array of address objects.")
	}
	return client.Optimizations.update(id.trim(), data, true)
}

if (require.main === module) run(reoptimize, { failureMessage: "Reoptimization failed." })
module.exports = reoptimize
