"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const options = Object.assign(inputs.pagination(environment), {
		query: common.query(environment),
		display: inputs.display(environment),
		fields: "address_id,address_alias,address_1",
	})
	return common.client(environment).AddressBookV5.getAddresses(options)
}

if (require.main === module) common.run(main)
module.exports = main

