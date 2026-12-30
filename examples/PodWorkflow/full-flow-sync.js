"use strict"

const run = require("../run-example")
const { createData, updateData, createdGuid, combinedError } = require("./full-flow-common")

// Usage: node examples/PodWorkflow/full-flow-sync.js UNUSED_WORKFLOW_ID
// Creates, reads, updates and deletes a disabled, nondefault workflow using async/await.
async function fullFlowAsync(client, args = []) {
	const data = createData(args)
	const created = await client.PodWorkflow.addPodWorkflow(data)
	const guid = createdGuid(created)
	let read
	let updated

	try {
		read = await client.PodWorkflow.getByGUID(guid)
		updated = await client.PodWorkflow.updateByGUID(guid, updateData(data))
	} catch (operationError) {
		try {
			await client.PodWorkflow.deleteByGUID(guid)
		} catch (cleanupError) {
			throw combinedError(operationError, cleanupError)
		}
		throw operationError
	}

	const deleted = await client.PodWorkflow.deleteByGUID(guid)
	return { created, read, updated, deleted }
}

if (require.main === module) run(fullFlowAsync, {
	failureMessage: "Workflow lifecycle failed. Check whether the supplied workflow ID still exists before retrying.",
})
module.exports = fullFlowAsync
