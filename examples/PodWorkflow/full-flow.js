"use strict"

const run = require("../run-example")
const { createData, updateData, createdGuid, combinedError } = require("./full-flow-common")

// Usage: node examples/PodWorkflow/full-flow.js UNUSED_WORKFLOW_ID
// Creates, reads, updates and deletes a disabled, nondefault workflow using callbacks.
function fullFlowCallbacks(client, args = []) {
	return new Promise((resolve, reject) => {
		const data = createData(args)
		const workflows = client.PodWorkflow
		let created
		let guid
		let read

		function cleanup(operationError) {
			try {
				workflows.deleteByGUID(guid, cleanupError => {
					reject(cleanupError ? combinedError(operationError, cleanupError) : operationError)
				})
			} catch (cleanupError) {
				reject(combinedError(operationError, cleanupError))
			}
		}

		function onUpdated(error, updated) {
			if (error) return cleanup(error)
			try {
				workflows.deleteByGUID(guid, (deleteError, deleted) => {
					if (deleteError) return reject(deleteError)
					resolve({ created, read, updated, deleted })
				})
			} catch (deleteError) {
				reject(deleteError)
			}
		}

		function onRead(error, result) {
			if (error) return cleanup(error)
			read = result
			try {
				workflows.updateByGUID(guid, updateData(data), onUpdated)
			} catch (updateError) {
				cleanup(updateError)
			}
		}

		workflows.addPodWorkflow(data, (error, result) => {
			if (error) return reject(error)
			created = result
			try {
				guid = createdGuid(created)
			} catch (guidError) {
				return reject(guidError)
			}
			try {
				workflows.getByGUID(guid, onRead)
			} catch (readError) {
				cleanup(readError)
			}
		})
	})
}

if (require.main === module) run(fullFlowCallbacks, {
	promise: false,
	failureMessage: "Workflow lifecycle failed. Check whether the supplied workflow ID still exists before retrying.",
})
module.exports = fullFlowCallbacks
