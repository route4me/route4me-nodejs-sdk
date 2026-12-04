"use strict"

const run = require("../run-example")

// Usage: node examples/Barcodes/save-barcodes.js ROUTE_ID DESTINATION_ID BARCODES_JSON
// Save the supplied barcode records to the selected route destination.
async function saveBarcodes(client, [routeId, destinationId, barcodesJson, ...extra]) {
	if (extra.length) throw new RangeError("Supply the route ID, destination ID and one JSON array of barcodes.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply a route ID.")
	const destination = Number(destinationId)
	if (typeof destinationId !== "string" || !/^\d+$/.test(destinationId) || !Number.isSafeInteger(destination) || destination < 1) {
		throw new RangeError("Supply a positive integer destination ID.")
	}
	let barcodes
	try {
		barcodes = JSON.parse(barcodesJson)
	} catch (error) {
		throw new RangeError("Supply a JSON array of barcode objects.")
	}
	if (!Array.isArray(barcodes) || barcodes.some(barcode => !barcode || typeof barcode !== "object" || Array.isArray(barcode))) {
		throw new RangeError("Supply a JSON array of barcode objects.")
	}
	return client.AddressBarcodes.save({ route_id: routeId.trim(), route_destination_id: destination, barcodes })
}

if (require.main === module) run(saveBarcodes)
module.exports = saveBarcodes
