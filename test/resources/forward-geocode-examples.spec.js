"use strict"

const assert = require("assert")
const sinon = require("sinon")
const request = require("superagent")
const Bluebird = require("bluebird")
const Route4Me = require("../..")
const Geocoding = require("../../src/resources/geocoding")
const { Route4MeApiError } = require("../../src/errors")
const forwardAddress = require("../../examples/Geocoding/forward-geocode-address")
const runWithBluebird = require("../../examples/Route4Me/options-promise-bluebird")

describe("Forward geocoding examples", () => {
	const key = "offline-geocoding-example-key"
	const address = "  São Paulo & Main + 0012  "
	const url = "https://api.route4me.com/api/geocoder.php"
	const matches = [
		{ lat: "0.000", lng: 0, address, extra: { missing: null, active: false, code: "0012" } },
		{ lat: -1.5, lng: "2.500", address: "Alternative match" },
	]
	let transport
	let get
	let forward
	let respond

	beforeEach(() => {
		respond = undefined
		transport = {}
		for (const method of ["set", "timeout", "redirects", "accept", "query", "type", "send"]) {
			transport[method] = sinon.stub().returns(transport)
		}
		transport.end = callback => { respond = callback; return transport }
		get = sinon.stub(request, "get").returns(transport)
		forward = sinon.spy(Geocoding.prototype, "forward")
	})
	afterEach(() => {
		forward.restore()
		get.restore()
	})

	const modes = [
		{ name: "native promise", constructor: Promise, invoke: args => forwardAddress(new Route4Me(key, { promise: true }), args) },
		{ name: "Bluebird", constructor: Bluebird, invoke: args => runWithBluebird(key, args) },
	]
	for (const { name, constructor: PromiseConstructor, invoke } of modes) {
		it(name + " returns the SDK promise and waits for the complete matches", async () => {
			const args = Object.freeze([address])
			const pending = invoke(args)
			assert.ok(pending instanceof PromiseConstructor)
			assert.strictEqual(pending, forward.firstCall.returnValue)
			assert.deepStrictEqual(forward.firstCall.args, [address])
			assert.strictEqual(get.callCount, 1)
			assert.strictEqual(get.firstCall.args[0], url)
			assert.deepStrictEqual(transport.query.firstCall.args[0], { format: "json", addresses: address, api_key: key })
			assert.strictEqual(transport.send.firstCall.args[0], null)
			assert.deepStrictEqual(args, [address])
			let settled = false
			pending.then(() => { settled = true })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			respond(null, { body: matches })
			assert.strictEqual(await pending, matches)
		})

		it(name + " preserves an empty matches response", async () => {
			const pending = invoke([address])
			const noMatches = []
			respond(null, { body: noMatches })
			assert.strictEqual(await pending, noMatches)
			assert.strictEqual(pending, forward.firstCall.returnValue)
			assert.strictEqual(get.callCount, 1)
		})

		it(name + " propagates the SDK request rejection", async () => {
			const pending = invoke([address])
			const failure = new Error("Synthetic geocoding failure")
			const rejected = assert.rejects(pending, error => {
				assert.ok(error instanceof Route4MeApiError)
				assert.strictEqual(error.innerError, failure)
				assert.strictEqual(error.statusCode, 403)
				assert.strictEqual(error.apiPath, url)
				return true
			})
			respond(failure, { statusCode: 403, request: { url } })
			await rejected
			assert.strictEqual(pending, forward.firstCall.returnValue)
			assert.strictEqual(get.callCount, 1)
		})

		it(name + " rejects missing, blank or extra address arguments before a request", () => {
			for (const args of [[], [undefined], [42], [""], ["  "], ["Main", "Street"]]) {
				assert.throws(() => invoke(args), RangeError)
			}
			assert.strictEqual(forward.callCount, 0)
			assert.strictEqual(get.callCount, 0)
		})
	}

	it("exports both operations without starting a request on import", () => {
		delete require.cache[require.resolve("../../examples/Geocoding/forward-geocode-address")]
		delete require.cache[require.resolve("../../examples/Route4Me/options-promise-bluebird")]
		assert.strictEqual(typeof require("../../examples/Geocoding/forward-geocode-address"), "function")
		assert.strictEqual(typeof require("../../examples/Route4Me/options-promise-bluebird"), "function")
		assert.strictEqual(forward.callCount, 0)
		assert.strictEqual(get.callCount, 0)
	})
})
