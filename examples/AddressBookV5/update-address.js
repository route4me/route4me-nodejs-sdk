"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const id = inputs.id(environment)
	const data = inputs.object(environment, "ROUTE4ME_ADDRESS_DATA")
	return common.client(environment).AddressBookV5.updateAddressById(id, data)
}

if (require.main === module) common.run(main)
module.exports = main

