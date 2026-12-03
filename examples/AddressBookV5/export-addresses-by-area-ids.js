"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const ids = inputs.strings(environment, "ROUTE4ME_TERRITORY_IDS")
	return common.client(environment).AddressBookV5.exportAddressesByAreaIds(ids, undefined)
}

if (require.main === module) common.run(main)
module.exports = main

