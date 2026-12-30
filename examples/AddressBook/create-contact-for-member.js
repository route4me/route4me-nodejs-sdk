"use strict"

const { Route4Me } = require("../../src")

async function main(environment = process.env) {
	if (!environment.ROUTE4ME_API_KEY) throw new Error("Set ROUTE4ME_API_KEY")
	if (typeof environment.ROUTE4ME_MEMBER_ID !== "string" || !/^\d+$/.test(environment.ROUTE4ME_MEMBER_ID)) {
		throw new Error("Set ROUTE4ME_MEMBER_ID to a nonnegative integer")
	}
	if (!environment.ROUTE4ME_CONTACT_JSON) throw new Error("Set ROUTE4ME_CONTACT_JSON")
	const memberId = Number(environment.ROUTE4ME_MEMBER_ID)
	const contact = JSON.parse(environment.ROUTE4ME_CONTACT_JSON)
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.AddressBook.createForMember(memberId, contact)
}

if (require.main === module) {
	main().then(result => {
		console.log(JSON.stringify(result, null, 2))
	}).catch(() => {
		console.error("Contact creation failed. Check the supplied member, contact and account access.")
		process.exitCode = 1
	})
}

module.exports = main
