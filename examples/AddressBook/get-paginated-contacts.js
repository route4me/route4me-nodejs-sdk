"use strict"

const common = require("../AddressBookV5/common")
const inputs = require("../AddressBookV5/inputs")

async function main(environment = process.env) {
	const ids = undefined === environment.ROUTE4ME_ADDRESS_IDS ? undefined : inputs.ids(environment)
	const options = inputs.legacyOptions(environment)
	return common.client(environment).AddressBook.list(ids, options)
}

if (require.main === module) common.run(main)
module.exports = main

