"use strict"

const common = require("../AddressBookV5/common")
const inputs = require("../AddressBookV5/inputs")

async function main(environment = process.env) {
	const ids = inputs.ids(environment)
	return common.client(environment).AddressBook.remove(ids)
}

if (require.main === module) common.run(main)
module.exports = main

