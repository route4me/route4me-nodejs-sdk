"use strict"

const { run, requireOrderId } = require("./order-example")

// Deletes only the selected orders.
async function removeOrders(client, orderIds) {
	if (!orderIds.length) throw new RangeError("Supply at least one order ID to remove.")
	const ids = orderIds.map(value => requireOrderId(value))
	return client.Orders.remove(ids)
}

if (require.main === module) run(removeOrders)
module.exports = removeOrders
