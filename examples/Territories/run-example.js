"use strict"

// Called only by the explicitly invoked command-line examples.
module.exports = function runExample(invoke) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	const fail = () => {
		console.error("Territory request failed.")
		process.exitCode = 1
	}
	try {
		const { Route4Me } = require("../../dist")
		const client = new Route4Me(apiKey, { promise: true })
		Promise.resolve(invoke(client)).then(result => console.log(JSON.stringify(result, null, 2))).catch(fail)
	} catch (error) {
		fail()
	}
}
