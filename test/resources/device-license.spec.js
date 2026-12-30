"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	const data = Object.freeze({ device_id: "example-device", device_type: "android_phone", format: "json" })

	beforeEach(() => {
		req = null
		response = { body: { status: true }, headers: { "content-type": "application/json" } }
		saMock.post("*", (r) => {
			req = r
			req.method = "POST"
			return response
		})
	})

	afterEach(() => saMock.clearRoutes())

	it("sends the device identifiers in query and JSON without changing caller data", (done) => {
		const client = new route4me.Route4Me(testApiKey)
		client.Members.verifyDeviceLicense(data, (err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal({ status: true })
			helper.expectRequest(req, "POST", "https://api.route4me.com/api/device/verify_device_license.php",
				{ device_id: "example-device", device_type: "android_phone" }, data)
			expect(data).not.to.have.property("api_key")
			done()
		})
	})

	it("supports promises and a configured V4 host while retaining the complete JSON reply", async () => {
		const client = new route4me.Route4Me(testApiKey, {
			promise: true, baseUrl: "https://device.example.invalid",
		})
		response.body = { status: false, message: "Device is not licensed", additional: { remaining: 0 } }
		const result = await client.Members.verifyDeviceLicense(data)
		expect(result).to.deep.equal(response.body)
		helper.expectRequest(req, "POST", "https://device.example.invalid/api/device/verify_device_license.php",
			{ device_id: "example-device", device_type: "android_phone" }, data)
	})

	it("preserves plain-text replies from the device endpoint", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		response = { body: {}, text: "Invalid device", headers: { "content-type": "text/plain; charset=utf-8" } }
		const result = await client.Members.verifyDeviceLicense(data)
		expect(result).to.equal("Invalid device")
	})

	it("keeps an empty JSON object as JSON even when raw text is available", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		response = { body: {}, text: "{}", headers: { "content-type": "application/json; charset=utf-8" } }
		const result = await client.Members.verifyDeviceLicense(data)
		expect(result).to.deep.equal({})
	})
})
