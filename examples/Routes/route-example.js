"use strict"

const Route4Me = require("../..")

function requireRouteId(id) {
	if (typeof id !== "string" || !id.trim()) throw new RangeError("Supply a route ID.")
	return id.trim()
}

function requireDestinationId(id) {
	const number = Number(id)
	if (!/^\d+$/.test(id) || !Number.isSafeInteger(number) || number < 1) {
		throw new RangeError("Supply a positive integer destination ID.")
	}
	return number
}

function requireJsonObject(input) {
	let value
	try {
		value = JSON.parse(input)
	} catch (error) {
		throw new RangeError("Supply valid JSON for the fields to update.")
	}
	if (!value || typeof value !== "object" || Array.isArray(value) || !Object.keys(value).length) {
		throw new RangeError("Supply at least one field in a JSON object.")
	}
	return value
}

async function run(operation) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	try {
		const client = Route4Me(apiKey, { promise: true })
		const result = await operation(client, process.argv.slice(2))
		console.log(JSON.stringify(result, null, 2))
	} catch (error) {
		console.error(error instanceof RangeError ? error.message : "The route request failed.")
		process.exitCode = 1
	}
}

module.exports = { run, requireRouteId, requireDestinationId, requireJsonObject }
