"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const filter = inputs.areaFilter(environment)
	return common.client(environment).AddressBookV5.exportAddressesByAreas(filter)
}

if (require.main === module) common.run(main)
module.exports = main

