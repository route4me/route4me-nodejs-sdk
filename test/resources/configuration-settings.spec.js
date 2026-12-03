"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	const client = new route4me.Route4Me(testApiKey)
	const resource = client.ConfigurationSettings
	const path = "/api.v4/configuration-settings.php"
	let req
	let response

	beforeEach(() => {
		req = null
		response = { result: "OK", affected: 1 }
		const methods = ["get", "post", "put", "del"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = "del" === method ? "DELETE" : method.toUpperCase()
				return { body: response, request: { url: r.url }, statusCode: 200 }
			})
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	describe("listMemberSettings", () => {
		it("reads the current member's V5 settings with a callback", done => {
			response = { data: [{ config_key: "display", config_value: "on" }] }
			resource.listMemberSettings((err, value) => {
				if (err) return done(err)
				expect(value).to.deep.equal(response)
				expect(req.url).to.equal("https://wh.route4me.com/modules/api/v5.0/member-configuration-settings")
				expect(req.method).to.equal("GET")
				expect(req.headers.authorization).to.equal("Bearer " + testApiKey)
				expect(req.query).to.deep.equal({})
				expect(req.body).to.equal(null)
				done()
			})
		})

		it("preserves caller filters and uses the configured V5 prefix in promise mode", async () => {
			const sdk = route4me(testApiKey, { promise: true, baseUrl5: "https://settings.example/prefix" })
			const filters = Object.freeze({ mcs: "group A", config_key: "name & value" })
			response = { data: [], meta: { total: 0 } }
			expect(await sdk.ConfigurationSettings.listMemberSettings(filters)).to.deep.equal(response)
			expect(req.url).to.equal("https://settings.example/prefix/api/v5.0/member-configuration-settings")
			expect(req.query).to.deep.equal(filters)
		})

		it("omits null filters and preserves an explicit empty string", async () => {
			const sdk = route4me(testApiKey, { promise: true })
			await sdk.ConfigurationSettings.listMemberSettings({ mcs: null, config_key: "" })
			expect(req.query).to.deep.equal({ config_key: "" })
		})

		it("rejects unsupported filters before sending a request", done => {
			resource.listMemberSettings({ other: "value" }, err => {
				expect(err).to.be.instanceof(TypeError)
				expect(req).to.equal(null)
				done()
			})
		})

		it("rejects invalid filter shapes in promise mode", async () => {
			const sdk = route4me(testApiKey, { promise: true })
			for (const bad of [[], false, { mcs: 1 }]) {
				let caught
				try {
					await sdk.ConfigurationSettings.listMemberSettings(bad)
				} catch (err) {
					caught = err
				}
				expect(caught).to.be.instanceof(TypeError)
			}
			expect(req).to.equal(null)
		})
	})

	const cases = [
		{ name: "create", method: "POST", args: ["example_key", ""],
			query: {}, body: { config_key: "example_key", config_value: "" } },
		{ name: "get", method: "GET", args: ["key with spaces & symbols"],
			query: { config_key: "key with spaces & symbols" }, body: null },
		{ name: "list", method: "GET", args: [], query: {}, body: null },
		{ name: "update", method: "PUT", args: ["example_key", "new value"],
			query: {}, body: { config_key: "example_key", config_value: "new value" } },
		{ name: "remove", method: "DELETE", args: ["example_key"],
			query: {}, body: { config_key: "example_key" } },
	]

	cases.forEach((tc) => {
		it(`${tc.name} sends the documented request and preserves the response`, (done) => {
			if ("GET" === tc.method) {
				response.data = [{ config_key: "example_key", config_value: "example_value" }]
			}
			resource[tc.name](...tc.args, (err, result) => {
				expect(err).not.exist
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, tc.method, client.baseUrl() + path, tc.query, tc.body)
				done()
			})
		})
	})

	it("preserves an empty settings list", (done) => {
		response = { result: "OK", affected: 0, data: [] }
		resource.list((err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal(response)
			done()
		})
	})

	it("supports reads in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response.data = [{ config_key: "example_key", config_value: "value" }]
		const result = await promiseClient.ConfigurationSettings.get("example_key")
		expect(result).to.deep.equal(response)
		helper.expectRequest(req, "GET", client.baseUrl() + path,
			{ config_key: "example_key" }, null)
	})

	it("supports writes in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		const result = await promiseClient.ConfigurationSettings.update("example_key", "0")
		expect(result).to.deep.equal(response)
		helper.expectRequest(req, "PUT", client.baseUrl() + path, {},
			{ config_key: "example_key", config_value: "0" })
	})

	it("reports unsuccessful API results through the callback", (done) => {
		response = { result: "ERROR", affected: 0 }
		resource.remove("example_key", (err, result) => {
			expect(err).to.be.an.instanceof(route4me.Route4MeApiError)
			expect(err.message).to.equal("ERROR")
			expect(result).to.equal(undefined)
			done()
		})
	})

	it("rejects malformed responses in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response = {}
		let error
		try {
			await promiseClient.ConfigurationSettings.list()
		} catch (err) {
			error = err
		}
		expect(error).to.be.an.instanceof(route4me.Route4MeValidationError)
	})
})
