"use strict"

function createData(args) {
	if (args.length !== 1 || typeof args[0] !== "string" || !args[0].trim()) {
		throw new RangeError("Supply one unused workflow ID.")
	}
	return {
		workflow_id: args[0].trim(),
		is_enabled: false,
		is_default: false,
		title: "Super title from 15",
		done_actions: [{ title: "Signee Name", type: "signeeName", required: true }],
		failed_actions: [{ title: "Signee Name Failed", type: "signeeName", required: false }],
	}
}

function updateData(data) {
	return Object.assign({}, data, { title: "A new Super title from 15" })
}

function createdGuid(created) {
	const guid = created && created.data && created.data.workflow_guid
	if (typeof guid !== "string" || !guid || /[^A-Za-z0-9._~-]/.test(guid) || guid === "." || guid === "..") {
		throw new Error("The creation response did not include a safe workflow GUID.")
	}
	return guid
}

function combinedError(operationError, cleanupError) {
	const error = new Error("The workflow operation and cleanup both failed.")
	error.operationError = operationError
	error.cleanupError = cleanupError
	return error
}

module.exports = { createData, updateData, createdGuid, combinedError }
