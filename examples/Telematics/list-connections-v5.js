"use strict"

async function listConnectionsV5(client, options) {
	return client.Telematics.listConnectionsV5(options)
}

module.exports = listConnectionsV5

if (require.main === module) {
	Promise.resolve().then(async () => {
		const apiKey = process.env.ROUTE4ME_API_KEY
		if (!apiKey) throw new Error("Set ROUTE4ME_API_KEY")
		const options = {}
		if (process.env.ROUTE4ME_CONNECTION_TOKEN !== undefined) {
			options.connection_token = process.env.ROUTE4ME_CONNECTION_TOKEN
		}
		const Route4Me = require("../../src").Route4Me
		await listConnectionsV5(new Route4Me(apiKey, { promise: true }), options)
		console.log("Connection listing completed")
	}).catch(() => {
		console.error("Connection listing failed. Check the API key and optional connection token.")
		process.exitCode = 1
	})
}
