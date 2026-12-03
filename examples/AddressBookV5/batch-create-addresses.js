"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const data = inputs.addresses(environment)
	return common.client(environment).AddressBookV5.addMultipleAddresses(data)
}

if (require.main === module) common.run(main)
module.exports = main

