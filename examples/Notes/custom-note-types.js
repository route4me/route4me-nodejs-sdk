"use strict"

const Route4Me = require("../../src").Route4Me

async function main() {
	const operation = process.argv[2]
	if (!["list", "create"].includes(operation) || !process.env.ROUTE4ME_API_KEY) {
		throw new Error("Choose list or create and set ROUTE4ME_API_KEY")
	}
	const notes = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true }).Notes
	let response
	if ("create" === operation) {
		if (!process.env.ROUTE4ME_CUSTOM_NOTE_TYPE_JSON) {
			throw new Error("Set ROUTE4ME_CUSTOM_NOTE_TYPE_JSON to the new type's JSON payload")
		}
		const data = JSON.parse(process.env.ROUTE4ME_CUSTOM_NOTE_TYPE_JSON)
		if (!data || !data.note_custom_type || !Array.isArray(data.note_custom_type_values)) {
			throw new Error("Supply note_custom_type and note_custom_type_values")
		}
		response = await notes.createCustomType(data)
	} else {
		response = await notes.listCustomTypes()
	}
	console.log(JSON.stringify(response, null, 2))
}

if (require.main === module) {
	main().catch(() => {
		console.error("Custom note type request failed. Check the operation, settings and account access.")
		process.exitCode = 1
	})
}
