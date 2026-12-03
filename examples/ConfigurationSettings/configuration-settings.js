"use strict"

const Route4Me = require("../../src").Route4Me

// Set ROUTE4ME_API_KEY and run one command explicitly:
// node examples/ConfigurationSettings/configuration-settings.js list
// node examples/ConfigurationSettings/configuration-settings.js get example_key
// node examples/ConfigurationSettings/configuration-settings.js create example_key example_value
// node examples/ConfigurationSettings/configuration-settings.js update example_key new_value
// node examples/ConfigurationSettings/configuration-settings.js remove example_key
// Create, update and remove change the account's settings.
async function main() {
	const [operation, key, value] = process.argv.slice(2)
	const allowed = ["list", "get", "create", "update", "remove"]
	if (!allowed.includes(operation)) {
		throw new Error("Choose list, get, create, update or remove")
	}
	if ("list" !== operation && !key) {
		throw new Error("A configuration key is required")
	}
	if (["create", "update"].includes(operation) && undefined === value) {
		throw new Error("A configuration value is required")
	}
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		throw new Error("Set ROUTE4ME_API_KEY before running this example")
	}
	const client = new Route4Me(apiKey, { promise: true })
	let result
	if ("list" === operation) {
		result = await client.ConfigurationSettings.list()
	} else if (["get", "remove"].includes(operation)) {
		result = await client.ConfigurationSettings[operation](key)
	} else {
		result = await client.ConfigurationSettings[operation](key, value)
	}
	console.log(JSON.stringify(result, null, 2))
}

if (require.main === module) {
	main().catch((err) => {
		console.error(err.message)
		process.exitCode = 1
	})
}
