"use strict"

// With an existing promise-enabled SDK client, request either reply by job ID.
// For example: const status = await readJobStatus(client, jobId)
function readJobStatus(client, jobId) {
	return client.AddressBookV5.getContactsJobStatus(jobId)
}

function readJobResult(client, jobId) {
	return client.AddressBookV5.getContactsJobResult(jobId)
}

module.exports = { readJobStatus, readJobResult }
