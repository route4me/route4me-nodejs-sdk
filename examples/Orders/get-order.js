"use strict"

const { run, requireOrderId } = require("./order-example")

async function getOrder(client, [orderId, ...extra]) {
	if (extra.length) throw new RangeError("Supply exactly one order ID.")
	const id = requireOrderId(orderId)
	return client.Orders.get(id)
}

if (require.main === module) run(getOrder)
module.exports = getOrder
