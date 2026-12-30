"use strict"

const { run, requireJsonObject } = require("./order-example")

// Creates an account-level custom-field definition.
async function addOrderCustomFields(client, [definitionJson, ...extra]) {
	if (extra.length) throw new RangeError("Supply one custom-field definition as JSON.")
	const definition = requireJsonObject(definitionJson)
	return client.Orders.createOrderCustomFields(definition)
}

if (require.main === module) run(addOrderCustomFields)
module.exports = addOrderCustomFields
