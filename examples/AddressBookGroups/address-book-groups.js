"use strict"

const Route4Me = require("../../src").Route4Me

// Set ROUTE4ME_API_KEY, then explicitly run an operation with a JSON payload.
// See README.md for examples of every operation.
async function main() {
	const [operation, payload = "{}"] = process.argv.slice(2)
	const input = JSON.parse(payload)
	const allowed = ["create", "get", "list", "update", "remove", "search", "contacts"]
	if (!allowed.includes(operation)) {
		throw new Error("Choose create, get, list, update, remove, search or contacts")
	}
	if (!input || "object" !== typeof input || Array.isArray(input)) {
		throw new Error("The payload must be a JSON object")
	}
	if (["get", "update", "remove", "contacts"].includes(operation) && !input.group_id) {
		throw new Error("group_id is required for this operation")
	}
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		throw new Error("Set ROUTE4ME_API_KEY before running this example")
	}
	const resource = new Route4Me(apiKey, { promise: true }).AddressBookGroups
	const commands = {
		create: () => resource.create(input),
		get: () => resource.get(input.group_id),
		list: () => resource.list(input),
		update: () => resource.update(input.group_id, input),
		remove: () => resource.remove(input.group_id),
		search: () => resource.search(input),
		contacts: () => resource.getContacts(input.group_id, input),
	}
	console.log(JSON.stringify(await commands[operation](), null, 2))
}

if (require.main === module) {
	main().catch((err) => {
		console.error(err.message)
		process.exitCode = 1
	})
}
