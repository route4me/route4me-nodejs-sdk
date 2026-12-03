"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const jobId = common.jobId(environment)
	return common.client(environment).AddressBookV5.getAddressesAsynchronousJobStatus(jobId)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
