"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const ids = inputs.ids(environment)
	return common.client(environment).AddressBookV5.getAddressesByIds(ids)
}

if (require.main === module) common.run(main)
module.exports = main

