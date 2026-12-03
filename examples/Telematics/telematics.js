"use strict"

const fs = require("fs")
const Route4Me = require("../../src").Route4Me

async function main() {
	const [operation, argument] = process.argv.slice(2)
	const apiKey = process.env.ROUTE4ME_API_KEY
	const apiToken = process.env.ROUTE4ME_TELEMATICS_TOKEN
	const connectionToken = process.env.ROUTE4ME_CONNECTION_TOKEN
	if (!["register", "list", "get", "create", "update", "remove", "vendors"].includes(operation)) {
		throw new Error("Choose register, list, get, create, update, remove or vendors")
	}
	if (!apiKey || ("register" !== operation && !apiToken)) {
		throw new Error("Set the Route4Me API key and the required telematics token")
	}
	if (["get", "update", "remove"].includes(operation) && !connectionToken) {
		throw new Error("Set ROUTE4ME_CONNECTION_TOKEN")
	}
	const client = new Route4Me(apiKey, { promise: true })
	const gateway = client.Telematics
	if ("register" === operation) {
		if (!/^[1-9][0-9]*$/.test(argument || "")) {
			throw new Error("Supply a numeric member ID")
		}
		await gateway.registerMember(argument)
	} else if ("list" === operation) {
		await gateway.listConnections(apiToken)
	} else if ("vendors" === operation) {
		await gateway.getVendorsInfo(apiToken)
	} else if ("get" === operation) {
		await gateway.getConnection(apiToken, connectionToken)
	} else if ("remove" === operation) {
		await gateway.removeConnection(apiToken, connectionToken)
	} else {
		if (!argument) throw new Error("Supply a connection JSON file")
		const data = JSON.parse(fs.readFileSync(argument, "utf8"))
		if ("create" === operation) await gateway.createConnection(apiToken, data)
		else await gateway.updateConnection(apiToken, connectionToken, data)
	}
	console.log("Operation completed")
}

if (require.main === module) {
	main().catch(() => {
		console.error("Operation failed. Check the selected command, required environment variables and input.")
		process.exitCode = 1
	})
}
