"use strict"

const { run, requireOrderId, requireJsonObject } = require("./order-example")

// Changes the selected order.
async function updateOrder(client, [orderId, orderJson, ...extra]) {
	if (extra.length) throw new RangeError("Supply the order ID and one JSON payload.")
	const id = requireOrderId(orderId)
	const order = requireJsonObject(orderJson)
	return client.Orders.update(id, order)
}

if (require.main === module) run(updateOrder)
module.exports = updateOrder
