"use strict"

const { run, requireOrderId } = require("./order-example")

// The optional tracking number is passed unchanged, including leading zeroes.
async function getOrderHistory(client, [orderId, trackingNumber, ...extra]) {
	if (extra.length) throw new RangeError("Supply an order ID and optionally one tracking number.")
	const id = requireOrderId(orderId)
	if (trackingNumber === undefined) return client.Orders.history(id)
	if (typeof trackingNumber !== "string" || !trackingNumber.trim()) {
		throw new RangeError("Supply a nonempty tracking number.")
	}
	return client.Orders.history(id, trackingNumber)
}

if (require.main === module) run(getOrderHistory)
module.exports = getOrderHistory
