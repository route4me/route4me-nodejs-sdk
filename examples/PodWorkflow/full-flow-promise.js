"use strict"

const run = require("../run-example")
const { createData, updateData, createdGuid, combinedError } = require("./full-flow-common")

// Usage: node examples/PodWorkflow/full-flow-promise.js UNUSED_WORKFLOW_ID
// Creates, reads, updates and deletes a disabled, nondefault workflow using then().
function fullFlowPromise(client, args = []) {
	let data
	let created
	let guid
	let read
	let updated

	return Promise.resolve()
		.then(() => {
			data = createData(args)
			return client.PodWorkflow.addPodWorkflow(data)
		})
		.then(result => {
			created = result
			guid = createdGuid(created)
			return Promise.resolve()
				.then(() => client.PodWorkflow.getByGUID(guid))
				.then(result => {
					read = result
					return client.PodWorkflow.updateByGUID(guid, updateData(data))
				})
				.catch(operationError => Promise.resolve()
					.then(() => client.PodWorkflow.deleteByGUID(guid))
					.then(
						() => { throw operationError },
						cleanupError => { throw combinedError(operationError, cleanupError) }
					))
		})
		.then(result => {
			updated = result
			return client.PodWorkflow.deleteByGUID(guid)
		})
		.then(deleted => ({ created, read, updated, deleted }))
}

if (require.main === module) run(fullFlowPromise, {
	failureMessage: "Workflow lifecycle failed. Check whether the supplied workflow ID still exists before retrying.",
})
module.exports = fullFlowPromise
