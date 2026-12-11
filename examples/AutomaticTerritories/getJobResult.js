"use strict"

const run = require("../run-example")

// Set ROUTE4ME_API_KEY and use the ID of an existing automatic territory job.
// Usage: node examples/AutomaticTerritories/getJobResult.js JOB_ID
async function getJobResult(client, [jobId, ...extra] = []) {
	if (extra.length || typeof jobId !== "string" || !jobId.trim()) {
		throw new RangeError("Supply exactly one existing automatic territory job ID.")
	}
	return client.AutomaticTerritories.getJobResult(encodeURIComponent(jobId.trim()))
}

if (require.main === module) run(getJobResult, { failureMessage: "The automatic territory job result request failed." })
module.exports = getJobResult
