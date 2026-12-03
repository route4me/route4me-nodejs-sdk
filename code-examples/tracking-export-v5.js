"use strict"

// Importing this example makes no requests. Explicit invocation exports one
// member's tracking history as CSV and returns the file bytes unchanged.
function exportTrackingHistory(client, memberId, callback) {
	return client.Tracking.exportHistory({
		member_id: memberId,
		format: "csv",
		time_period: "today",
	}, callback)
}

module.exports = exportTrackingHistory

if (require.main === module) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	const memberId = Number(process.env.ROUTE4ME_MEMBER_ID)
	if (!apiKey || !Number.isSafeInteger(memberId) || memberId <= 0) {
		process.stderr.write("Set ROUTE4ME_API_KEY and a positive ROUTE4ME_MEMBER_ID before running this example.\n")
		process.exitCode = 1
	} else {
		const { Route4Me } = require("../src")
		exportTrackingHistory(new Route4Me(apiKey, { promise: true }), memberId).then((bytes) => {
			process.stdout.write(bytes)
		}, (error) => {
			process.stderr.write(`${error.message}\n`)
			process.exitCode = 1
		})
	}
}
