"use strict"

const common = require("../AddressBookV5/common")

async function main(environment = process.env) {
	return common.client(environment).AddressBook.list([])
}

if (require.main === module) common.run(main)
module.exports = main

