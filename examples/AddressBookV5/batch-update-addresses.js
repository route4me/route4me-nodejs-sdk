"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const ids = inputs.ids(environment)
	const data = Object.assign({}, inputs.object(environment, "ROUTE4ME_ADDRESS_DATA"), { address_ids: ids })
	return common.client(environment).AddressBookV5.updateAddressesByIds(data)
}

if (require.main === module) common.run(main)
module.exports = main

