"use strict"

const Route4Me = require("../..")

class UsageError extends Error {}

async function runExample(example) {
	try {
		const apiKey = process.env.ROUTE4ME_API_KEY
		if (!apiKey) throw new UsageError("Set ROUTE4ME_API_KEY before running this example.")
		const client = Route4Me(apiKey, { promise: true })
		const result = await example(client.Optimizations, process.argv.slice(2))
		console.log(result)
	} catch (err) {
		console.error(err instanceof UsageError ? err.message : "The optimization request failed.")
		process.exitCode = 1
	}
}

module.exports = { runExample, UsageError }
