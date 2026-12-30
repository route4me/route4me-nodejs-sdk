"use strict"

// Deletes only the territory identified by the supplied ID when explicitly invoked.
function removeTerritory(client, territoryId, callback) {
	return client.Territories.remove(territoryId, callback)
}
module.exports = removeTerritory

if (require.main === module) {
	const id = process.argv[2]
	if (!id) {
		console.error("Usage: node examples/Territories/remove.js <territory-id>")
		process.exitCode = 1
	} else require("./run-example")(client => removeTerritory(client, id))
}
