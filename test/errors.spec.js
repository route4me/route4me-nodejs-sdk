"use strict"

const assert = require("assert")
const sinon = require("sinon")
const request = require("superagent")
const route4me = require("../dist")

describe("Request error contracts", () => {
	const apiPath = "https://sdk-errors.example/api/geocoder.php?request_id=synthetic"
	let sandbox
	let response
	let transportError
	let sent

	beforeEach(() => {
		sandbox = sinon.createSandbox()
		response = { statusCode: 200, request: { url: apiPath }, body: { value: "example" } }
		transportError = null
		sent = 0
		// Replace the transport before any request can create a socket.
		sandbox.stub(request, "get").callsFake(() => {
			const transport = {}
			for (const method of ["set", "timeout", "redirects", "accept", "query", "type", "send"]) {
				transport[method] = () => transport
			}
			transport.end = callback => {
				sent++
				setTimeout(() => callback(transportError, response), 0)
				return transport
			}
			return transport
		})
	})

	afterEach(() => sandbox.restore())

	function outcome(mode, operation) {
		if (mode === "promise") {
			return operation().then(value => ({ value }), error => ({ error }))
		}
		return new Promise((resolve, reject) => {
			const returned = operation((error, value) => {
				try {
					if (error) assert.strictEqual(value, undefined)
					resolve({ error, value })
				} catch (err) {
					reject(err)
				}
			})
			assert.strictEqual(returned, undefined)
		})
	}

	for (const mode of ["callback", "promise"]) {
		describe(mode, () => {
			function client(options) {
				return route4me("test-key", Object.assign({
					baseUrl: "https://sdk-errors.example",
					promise: mode === "promise",
				}, options))
			}

			for (const statusCode of [400, 503]) {
				it("preserves HTTP " + statusCode + " details and bypasses response validation", async () => {
					response.statusCode = statusCode
					response.body = { errors: ["Synthetic response error"] }
					transportError = Object.assign(new Error("Synthetic HTTP failure"), {
						status: statusCode,
						response,
					})
					const validate = sinon.spy(value => value)
					const sdk = client({ validate })
					const { error } = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
					assert(error instanceof route4me.Route4MeApiError)
					assert(error instanceof route4me.Route4MeError)
					assert.strictEqual(error.message, transportError.message)
					assert.strictEqual(error.statusCode, statusCode)
					assert.strictEqual(error.apiPath, apiPath)
					assert.strictEqual(error.innerError, transportError)
					assert.strictEqual(error.innerError.response, response)
					assert.strictEqual(error.code, undefined)
					assert.strictEqual(error.response, undefined)
					assert.strictEqual(validate.callCount, 0)
					assert.strictEqual(sent, 1)
				})
			}

			it("keeps a transport code on innerError when no response is available", async () => {
				response = undefined
				transportError = Object.assign(new Error("Connection reset"), { code: "ECONNRESET" })
				const sdk = client()
				const { error } = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
				assert(error instanceof route4me.Route4MeApiError)
				assert.strictEqual(error.message, "Connection reset")
				assert.strictEqual(error.innerError, transportError)
				assert.strictEqual(error.innerError.code, "ECONNRESET")
				assert.strictEqual(error.code, undefined)
				assert.strictEqual("statusCode" in error, false)
				assert.strictEqual("apiPath" in error, false)
			})

			it("retains timeout details without assigning an HTTP status", async () => {
				response = null
				transportError = Object.assign(new Error("Response timeout"), {
					code: "ECONNABORTED", timeout: 5000, errno: "ETIMEDOUT",
				})
				const sdk = client()
				const { error } = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
				assert(error instanceof route4me.Route4MeApiError)
				assert.strictEqual(error.innerError, transportError)
				assert.strictEqual(error.innerError.timeout, 5000)
				assert.strictEqual(error.innerError.code, "ECONNABORTED")
				assert.strictEqual(error.innerError.errno, "ETIMEDOUT")
				assert.strictEqual(error.statusCode, undefined)
				assert.strictEqual(error.apiPath, undefined)
			})

			it("reports a resource validation failure with the original data", async () => {
				response.body = { authenticated: "invalid", member_id: 7 }
				const sdk = client()
				const { error } = await outcome(mode, cb => sdk.Members.validateSession(7, "session", cb))
				assert(error instanceof route4me.Route4MeValidationError)
				assert.strictEqual(error.message, "Invalid response")
				assert.strictEqual(error.data, response.body)
				assert.strictEqual(error.innerError, null)
				assert.strictEqual(error.statusCode, undefined)
				assert.strictEqual(error.apiPath, undefined)
			})

			it("allows a resource API error to retain a successful HTTP status", async () => {
				response.body = { authenticated: false, member_id: 7 }
				const sdk = client()
				const { error } = await outcome(mode, cb => sdk.Members.validateSession(7, "session", cb))
				assert(error instanceof route4me.Route4MeApiError)
				assert.strictEqual(error.message, "Not authenticated")
				assert.strictEqual(error.statusCode, 200)
				assert.strictEqual(error.apiPath, apiPath)
				assert.strictEqual(error.innerError, null)
			})

			it("passes through an application validation error and its cause unchanged", async () => {
				const cause = new Error("Application constraint")
				const failure = new route4me.Route4MeValidationError("Rejected response", response.body, cause)
				const validate = sinon.spy((body, context, res) => {
					assert.strictEqual(body, response.body)
					assert.strictEqual(context, "Geocoding.Forward")
					assert.strictEqual(res, response)
					return failure
				})
				const sdk = client({ validate })
				const { error } = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
				assert.strictEqual(error, failure)
				assert.strictEqual(error.innerError, cause)
				assert.strictEqual(validate.callCount, 1)
			})

			it("passes through a plain Error returned by an application validator", async () => {
				const failure = new Error("Application validation failed")
				const sdk = client({ validate: () => failure })
				const { error } = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
				assert.strictEqual(error, failure)
				assert.strictEqual(error instanceof route4me.Route4MeError, false)
			})

			it("does not infer an error from arbitrary successful JSON without a validator", async () => {
				response.body = { errors: ["Example body value"] }
				const sdk = client()
				const result = await outcome(mode, cb => sdk.Geocoding.forward("example", cb))
				assert(!result.error)
				assert.strictEqual(result.value, response.body)
			})
		})
	}

	it("rejects through an explicit Promise constructor without invoking a supplied callback", async () => {
		response = undefined
		transportError = new Error("Synthetic transport failure")
		const callback = sinon.spy()
		const sdk = route4me("test-key", { promise: Promise })
		await assert.rejects(sdk.Geocoding.forward("example", callback), error => {
			assert(error instanceof route4me.Route4MeApiError)
			assert.strictEqual(error.innerError, transportError)
			return true
		})
		assert.strictEqual(callback.callCount, 0)
	})
})
