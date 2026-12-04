"use strict"

const runExample = require("../run-example")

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

function run(operation) {
	return runExample(operation, { failureMessage: "The order request failed." })
}

module.exports = { run, requireOrderId, requireJsonObject }
