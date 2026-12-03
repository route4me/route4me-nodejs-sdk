"use strict"

// Importing this example sends no request. The caller supplies a configured client.
function listWorkflows(client, options, callback) {
	if ("function" === typeof options && undefined === callback) {
		return client.PodWorkflow.getPodWorkflows(options)
	}
	const filters = options ? Object.assign({}, options) : options
	return client.PodWorkflow.getPodWorkflows(filters, callback)
}

module.exports = listWorkflows

// Run directly to list one page. Credentials stay in the process environment.
if (require.main === module) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
	} else {
		const { Route4Me } = require("../../dist")
		const client = new Route4Me(apiKey, { promise: true })
		listWorkflows(client, { per_page: 25 })
			.then(result => console.log(JSON.stringify(result, null, 2)))
			.catch(() => {
				console.error("Workflow lookup failed.")
				process.exitCode = 1
			})
	}
}
