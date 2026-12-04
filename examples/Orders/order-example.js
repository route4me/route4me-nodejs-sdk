"use strict"

const Route4Me = require("../..")

function requireOrderId(value) {
	const id = Number(value)
	if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
		throw new RangeError("Supply a positive integer order ID.")
	}
	return id
}

function requireJsonObject(input, allowEmpty = false) {
	let value
	try {
		value = JSON.parse(input)
	} catch (error) {
		throw new RangeError("Supply a JSON object.")
	}
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		throw new RangeError("Supply a JSON object.")
	}
	if (!allowEmpty && !Object.keys(value).length) throw new RangeError("Supply at least one field.")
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
		const result = await operation(Route4Me(apiKey, { promise: true }), process.argv.slice(2))
		console.log(JSON.stringify(result, null, 2))
	} catch (error) {
		console.error(error instanceof RangeError ? error.message : "The order request failed.")
		process.exitCode = 1
	}
}

module.exports = { run, requireOrderId, requireJsonObject }
