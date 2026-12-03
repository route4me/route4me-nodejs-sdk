"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const id = common.jobId(environment)
	return common.client(environment).AddressBookV5.getAddressesAsynchronousJobResult(id)
}

if (require.main === module) common.run(main)
module.exports = main

