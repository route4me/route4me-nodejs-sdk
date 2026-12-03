"use strict"

const common = require("./common")

async function main(environment = process.env) {
	return common.client(environment).AddressBookV5.getAddressCustomFields()
}

if (require.main === module) common.run(main)
module.exports = main

