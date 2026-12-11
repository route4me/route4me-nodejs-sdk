"use strict"

const { run, requireJsonObject } = require("./order-example")

// No arguments use the historical first-page defaults. Supplied JSON replaces
// those defaults. Return the raw SDK result without fetching subsequent pages.
async function getArchivedOrders(client, [input, ...extra]) {
	if (extra.length) throw new RangeError("Supply at most one JSON object containing archive options.")
	const options = input === undefined
		? { cursor: "", per_page: 10, filters: [] }
		: requireJsonObject(input, true)
	return client.Orders.archive(options)
}

if (require.main === module) run(getArchivedOrders)
module.exports = getArchivedOrders
