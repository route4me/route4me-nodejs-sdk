"use strict"

const { run, requireOrderId } = require("./order-example")

// With no IDs, Orders.list() retrieves the first 30 orders. This makes one SDK request
// and returns its array of complete order records without selecting fields.
async function listOrders(client, orderIds) {
	if (!orderIds.length) return client.Orders.list()
	const ids = orderIds.map(requireOrderId)
	return client.Orders.list(ids)
}

if (require.main === module) run(listOrders)
module.exports = listOrders
