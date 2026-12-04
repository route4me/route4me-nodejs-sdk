"use strict"

const { run, requireRouteId } = require("./route-example")

// Changes the selected route. Usage: ROUTE_ID ADDRESSES_JSON [--optimal-position=false]
// The SDK chooses optimal positions by default; the flag explicitly disables that option.
async function linkAddresses(client, [routeId, addressesJson, option, ...extra]) {
	const id = requireRouteId(routeId)
	if (extra.length || (option !== undefined && option !== "--optimal-position=false")) {
		throw new RangeError("Usage: ROUTE_ID ADDRESSES_JSON [--optimal-position=false]")
	}
	let addresses
	try { addresses = JSON.parse(addressesJson) } catch (error) {
		throw new RangeError("Supply the addresses as a JSON array of objects.")
	}
	if (!Array.isArray(addresses) || addresses.some(address => !address || typeof address !== "object" || Array.isArray(address))) {
		throw new RangeError("Supply the addresses as a JSON array of objects.")
	}
	if (option === "--optimal-position=false") {
		return client.Routes.linkAddress(id, addresses, { optimalPosition: false })
	}
	return client.Routes.linkAddress(id, addresses)
}

if (require.main === module) run(linkAddresses)
module.exports = linkAddresses
