"use strict"

const run = require("../run-example")

function positiveInteger(value, name) {
	const number = Number(value)
	if (typeof value !== "string" || !/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) {
		throw new RangeError("Supply a positive integer " + name + ".")
	}
	return number
}

// Usage: node examples/Barcodes/get-barcodes.js ROUTE_ID DESTINATION_ID LIMIT [CURSOR]
// Read one page and return the full response, including any pagination fields.
async function getBarcodes(client, [routeId, destinationId, limit, cursor, ...extra]) {
	if (extra.length) throw new RangeError("Supply the route ID, destination ID, limit and at most one cursor.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply a route ID.")
	const destination = positiveInteger(destinationId, "destination ID")
	const count = positiveInteger(limit, "limit")
	if (cursor !== undefined && typeof cursor !== "string") throw new RangeError("Supply the cursor as text.")
	return client.AddressBarcodes.get(routeId.trim(), destination, count, cursor === undefined ? null : cursor)
}

if (require.main === module) run(getBarcodes)
module.exports = getBarcodes
