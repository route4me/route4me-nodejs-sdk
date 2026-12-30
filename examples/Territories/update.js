"use strict"

function updateTerritory(client, territoryId, data, callback) {
	return client.Territories.update(territoryId, data, callback)
}
module.exports = updateTerritory

if (require.main === module) {
	const id = process.argv[2]
	const filename = process.argv[3]
	if (!id || !filename) {
		console.error("Usage: node examples/Territories/update.js <territory-id> <payload.json>")
		process.exitCode = 1
	} else {
		try {
			const data = JSON.parse(require("fs").readFileSync(filename, "utf8"))
			if (null === data || "object" !== typeof data || Array.isArray(data)) throw new Error("Invalid JSON object")
			require("./run-example")(client => updateTerritory(client, id, data))
		} catch (error) {
			console.error("Unable to read the territory JSON object.")
			process.exitCode = 1
		}
	}
}
