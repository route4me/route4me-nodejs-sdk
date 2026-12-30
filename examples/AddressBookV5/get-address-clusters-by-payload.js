"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const precision = common.integer(environment, "ROUTE4ME_CLUSTER_PRECISION", 5, 1)
	if (precision > 12) {
		throw new common.InputError("ROUTE4ME_CLUSTER_PRECISION must be between 1 and 12")
	}
	const options = { filter: { query: common.query(environment) }, clustering: { precision } }
	return common.client(environment).AddressBookV5.getAddressClustersByBodyPayload(options)
}

if (require.main === module) common.run(main)
module.exports = main

