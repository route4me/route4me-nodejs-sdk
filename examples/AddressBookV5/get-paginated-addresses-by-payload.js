"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const options = {
		fields: ["address_id", "address_alias", "address_1"],
		filter: { query: common.query(environment) },
		page: common.integer(environment, "ROUTE4ME_PAGE", 1, 1),
		per_page: common.integer(environment, "ROUTE4ME_PER_PAGE", 10, 1),
	}
	return common.client(environment).AddressBookV5.getAddressesPaginatedByBodyPayload(options)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
