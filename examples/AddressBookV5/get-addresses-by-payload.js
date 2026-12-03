"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const options = {
		fields: ["address_id", "address_alias", "address_1"],
		filter: { query: common.query(environment) },
		offset: common.integer(environment, "ROUTE4ME_OFFSET", 0, 0),
		limit: common.integer(environment, "ROUTE4ME_LIMIT", 10, 1),
	}
	return common.client(environment).AddressBookV5.getAddressesByBodyPayload(options)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
