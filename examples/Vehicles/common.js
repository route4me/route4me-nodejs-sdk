"use strict"

function text(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !value.trim()) throw new Error(`Set ${name}`)
	return value
}

function idValue(value) {
	if ("string" !== typeof value || !/^[A-Za-z0-9_-]+$/.test(value)) {
		throw new Error("Supply a nonempty ID without path or query separators")
	}
	return value
}

function id(environment, name) {
	return idValue(text(environment, name))
}

function readJson(environment, name) {
	return JSON.parse(text(environment, name))
}

function readObject(environment, name = "ROUTE4ME_PAYLOAD_JSON") {
	const value = readJson(environment, name)
	if (!value || "object" !== typeof value || Array.isArray(value)) {
		throw new Error(`Supply a JSON object in ${name}`)
	}
	return value
}

function options(environment) {
	return undefined === environment.ROUTE4ME_OPTIONS_JSON ? {} : readObject(environment, "ROUTE4ME_OPTIONS_JSON")
}

function vehicleIds(environment) {
	const values = readJson(environment, "ROUTE4ME_VEHICLE_IDS_JSON")
	if (!Array.isArray(values) || !values.length) throw new Error("Supply a nonempty array of vehicle IDs")
	return values.map(idValue)
}

function vehicles(environment) {
	const values = readJson(environment, "ROUTE4ME_VEHICLES_JSON")
	if (!Array.isArray(values) || !values.length) throw new Error("Supply a nonempty array of vehicle objects")
	values.forEach((value) => {
		if (!value || "object" !== typeof value || Array.isArray(value)) throw new Error("Supply vehicle objects")
		idValue(value.vehicle_id)
	})
	return values
}

function client(environment) {
	const apiKey = text(environment, "ROUTE4ME_API_KEY")
	const { Route4Me } = require("../../dist")
	return new Route4Me(apiKey, { promise: true })
}

function cli(main) {
	main()
		.then(result => console.log(JSON.stringify(result, null, 2)))
		.catch(error => {
			if (error && Number.isInteger(error.statusCode)) console.error(`HTTP ${error.statusCode}`)
			console.error("Vehicle operation failed. Check the example inputs, job state and account permissions.")
			process.exitCode = 1
		})
}

module.exports = { text, id, readObject, options, vehicleIds, vehicles, client, cli }
