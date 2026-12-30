"use strict"

function listTerritoriesV5(client, options, callback) {
	return client.TerritoriesV5.list(options, callback)
}
module.exports = listTerritoriesV5

if (require.main === module) require("./run-example")(client => listTerritoriesV5(client))
