"use strict"

const common = require("../AddressBookV5/common")
const inputs = require("../AddressBookV5/inputs")

async function main(environment = process.env) {
	const id = inputs.id(environment)
	const data = inputs.object(environment, "ROUTE4ME_ADDRESS_DATA")
	return common.client(environment).AddressBook.update(id, data)
}

if (require.main === module) common.run(main)
module.exports = main

