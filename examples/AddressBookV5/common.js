"use strict"

const { Route4Me } = require("../../src")

class InputError extends Error {}

function client(environment) {
	if (!environment.ROUTE4ME_API_KEY) {
		throw new InputError("Set ROUTE4ME_API_KEY")
	}
	return new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
}

function integer(environment, name, fallback, minimum) {
	const value = undefined === environment[name] ? fallback : Number(environment[name])
	if (!Number.isSafeInteger(value) || value < minimum) {
		throw new InputError(`${name} must be an integer of at least ${minimum}`)
	}
	return value
}

function jobId(environment) {
	const value = environment.ROUTE4ME_ADDRESS_JOB_ID
	if ("string" !== typeof value || !value.trim() || "." === value || ".." === value) {
		throw new InputError("Set ROUTE4ME_ADDRESS_JOB_ID to an existing address job ID")
	}
	return value
}

function query(environment) {
	return environment.ROUTE4ME_ADDRESS_QUERY || ""
}

function run(main) {
	return main().then((response) => {
		console.log(JSON.stringify(response, null, 2))
	}).catch(error => {
		console.error(error instanceof InputError ? error.message : "Address Book request failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = { InputError, client, integer, jobId, query, run }
