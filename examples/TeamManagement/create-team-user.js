"use strict"

const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const user = input.teamUser(input.userInput(environment))
	if (!/^[1-9]\d*$/.test(String(user.OWNER_MEMBER_ID)) || !["string", "number"].includes(typeof user.OWNER_MEMBER_ID)) {
		throw new Error("Supply a positive OWNER_MEMBER_ID")
	}
	user.new_password = input.required(environment, "ROUTE4ME_NEW_USER_PASSWORD")
	return input.createClient(apiKey).TeamManagement.create(user)
}

if (require.main === module) input.cli(main)
module.exports = main
