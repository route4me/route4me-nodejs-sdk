"use strict"

// Importing this example makes no requests. Pass an explicit file and client.
function uploadTeamFile(client, file, options, callback) {
	return client.FileUploading.uploadTeamFile(file, options, callback)
}

if (require.main === module) {
	const key = process.env.ROUTE4ME_API_KEY
	const [file, tags] = process.argv.slice(2)
	if (!key || !file) {
		console.error("Set ROUTE4ME_API_KEY and pass a file path, then optional tags text.")
		process.exitCode = 1
	} else {
		const client = require("../../src")(key, { promise: true })
		uploadTeamFile(client, file, { tags })
			.then(() => console.log("Team file upload completed."))
			.catch(() => {
				console.error("Team file upload failed.")
				process.exitCode = 1
			})
	}
}

module.exports = uploadTeamFile
