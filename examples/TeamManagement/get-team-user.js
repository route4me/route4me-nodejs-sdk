"use strict"

const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const id = input.memberId(environment)
	return input.createClient(apiKey).TeamManagement.get(id)
}

if (require.main === module) input.cli(main)
module.exports = main
