"use strict"

const common = require("../AddressBookV5/common")
const inputs = require("../AddressBookV5/inputs")

async function main(environment = process.env) {
	const options = Object.assign(inputs.pagination(environment), { routed: true })
	return common.client(environment).AddressBook.list(undefined, options)
}

if (require.main === module) common.run(main)
module.exports = main

