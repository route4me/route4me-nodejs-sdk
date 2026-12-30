"use strict"

// With an existing promise-enabled SDK client, request either reply by job ID.
// A running job returns {status: "processing"}. On HTTP 303 the client follows
// the redirect and returns the result. Failed (500) and cancelled (409) jobs reject.
// For example: const status = await readJobStatus(client, jobId)
function readJobStatus(client, jobId) {
	return client.AddressBookV5.getContactsJobStatus(jobId)
}

function readJobResult(client, jobId) {
	return client.AddressBookV5.getContactsJobResult(jobId)
}

module.exports = { readJobStatus, readJobResult }
