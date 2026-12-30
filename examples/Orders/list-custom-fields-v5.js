"use strict"

const { Route4Me } = require("../../src")

async function main(environment = process.env) {
	if (!environment.ROUTE4ME_API_KEY) throw new Error("Set ROUTE4ME_API_KEY")
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.Orders.listCustomFieldsV5()
}

if (require.main === module) {
	main().then((result) => {
		console.log(JSON.stringify(result, null, 2))
	}).catch(() => {
		console.error("Custom-field listing failed. Check credentials and account access.")
		process.exitCode = 1
	})
}

module.exports = main
