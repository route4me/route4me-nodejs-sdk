"use strict"

const Route4Me = require("..")

async function run(operation, { promise = true, failureMessage = "The request failed." } = {}) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	try {
		const client = Route4Me(apiKey, { promise })
		const result = await operation(client, process.argv.slice(2))
		console.log(JSON.stringify(result, null, 2))
	} catch (error) {
		console.error(error instanceof RangeError ? error.message : failureMessage)
		process.exitCode = 1
	}
}

module.exports = run
