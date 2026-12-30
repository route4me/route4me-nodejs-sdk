"use strict"

function listTerritories(client, callback) {
	return client.Territories.list(callback)
}
module.exports = listTerritories

if (require.main === module) require("./run-example")(client => listTerritories(client))
