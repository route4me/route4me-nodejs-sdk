"use strict"

const common = require("../AddressBookV5/common")
const inputs = require("../AddressBookV5/inputs")

async function main(environment = process.env) {
	const options = Object.assign(inputs.legacyOptions(environment), { fields: "address_id,address_alias,address_1" })
	return common.client(environment).AddressBook.search(common.query(environment), options)
}

if (require.main === module) common.run(main)
module.exports = main

