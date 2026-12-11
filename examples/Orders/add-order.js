"use strict"

const { run, requireJsonObject } = require("./order-example")

// Creates an order using the supplied payload.
async function addOrder(client, [orderJson, ...extra]) {
	if (extra.length) throw new RangeError("Supply one order payload as JSON.")
	const order = requireJsonObject(orderJson)
	return client.Orders.create(order)
}

if (require.main === module) run(addOrder)
module.exports = addOrder
