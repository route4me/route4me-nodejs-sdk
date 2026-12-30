"use strict"

function getTerritory(client, territoryId, options, callback) {
	return client.Territories.get(territoryId, options, callback)
}
module.exports = getTerritory

if (require.main === module) {
	const id = process.argv[2]
	if (!id) {
		console.error("Usage: node examples/Territories/get.js <territory-id>")
		process.exitCode = 1
	} else require("./run-example")(client => getTerritory(client, id))
}
