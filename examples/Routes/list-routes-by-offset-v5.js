"use strict"

const { Route4Me } = require("../../src")

async function main(environment = process.env) {
	if (!environment.ROUTE4ME_API_KEY) throw new Error("Set ROUTE4ME_API_KEY")
	const options = {
		limit: undefined === environment.ROUTE4ME_LIMIT ? 10 : Number(environment.ROUTE4ME_LIMIT),
		offset: undefined === environment.ROUTE4ME_OFFSET ? 0 : Number(environment.ROUTE4ME_OFFSET),
	}
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.Routes.listByOffsetV5(options)
}

if (require.main === module) {
	main().then((result) => {
		console.log(JSON.stringify(result, null, 2))
	}).catch(() => {
		console.error("Route listing failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = main
