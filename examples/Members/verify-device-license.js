"use strict"

const Route4Me = require("../../src").Route4Me

async function main() {
	if (!process.env.ROUTE4ME_API_KEY || !process.env.ROUTE4ME_DEVICE_ID || !process.env.ROUTE4ME_DEVICE_TYPE) {
		throw new Error("Set ROUTE4ME_API_KEY, ROUTE4ME_DEVICE_ID and ROUTE4ME_DEVICE_TYPE")
	}
	const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
	const response = await client.Members.verifyDeviceLicense({
		device_id: process.env.ROUTE4ME_DEVICE_ID,
		device_type: process.env.ROUTE4ME_DEVICE_TYPE,
		format: "json",
	})
	console.log(JSON.stringify({ status: response && response.status,
		text_response: "string" === typeof response }))
}

if (require.main === module) {
	main().catch(() => {
		console.error("Device license request failed. Check the device settings and account access.")
		process.exitCode = 1
	})
}
