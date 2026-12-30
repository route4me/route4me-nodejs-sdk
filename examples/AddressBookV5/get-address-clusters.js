"use strict"

const common = require("./common")
const inputs = require("./inputs")

async function main(environment = process.env) {
	const options = { query: common.query(environment), display: inputs.display(environment) }
	return common.client(environment).AddressBookV5.getAddressClusters(options)
}

if (require.main === module) common.run(main)
module.exports = main

