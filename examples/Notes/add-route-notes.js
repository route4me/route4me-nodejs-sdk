"use strict"

const Route4Me = require("../..")

function requireText(value, name) {
	if (typeof value !== "string" || !value.trim()) throw new RangeError("Supply " + name + ".")
	return value
}

function coordinate(value, limit, name) {
	requireText(value, name)
	const number = Number(value)
	if (!Number.isFinite(number) || Math.abs(number) > limit) {
		throw new RangeError("Supply a valid " + name + ".")
	}
	return number
}

async function addRouteNote(client, [routeId, destinationId, note, deviceType, latitude, longitude, file, ...extra]) {
	if (extra.length) throw new RangeError("Supply at most one attachment path.")
	const id = requireText(routeId, "a route ID").trim()
	const addressId = Number(destinationId)
	if (typeof destinationId !== "string" || !/^\d+$/.test(destinationId) || !Number.isSafeInteger(addressId) || addressId < 1) {
		throw new RangeError("Supply a positive integer destination ID.")
	}
	const data = {
		routeId: id,
		addressId,
		note: requireText(note, "the note text"),
		deviceType: requireText(deviceType, "the device type").trim(),
		deviceLatitude: coordinate(latitude, 90, "latitude"),
		deviceLongitude: coordinate(longitude, 180, "longitude"),
		type: "web",
	}
	if (file !== undefined) data.file = requireText(file, "an attachment path")
	return client.Notes.create(data)
}

async function run() {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	try {
		const client = Route4Me(apiKey, { promise: true })
		const result = await addRouteNote(client, process.argv.slice(2))
		console.log(JSON.stringify(result, null, 2))
	} catch (error) {
		console.error("Adding the note failed. Check the arguments, attachment path and API access.")
		process.exitCode = 1
	}
}

if (require.main === module) run()
module.exports = addRouteNote
