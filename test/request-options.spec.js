"use strict"

const sinon = require("sinon")
const request = require("superagent")
const RequestManager = require("../dist/request-manager")

describe("request options ownership", () => {
	const key = "dummy-sdk-key"
	const baseUrl = "https://v4.sdk.test"
	const baseUrl5 = "https://v5.sdk.test"
	const logger = { debug() {}, info() {}, warn() {}, error() {} }
	let transport, get

	beforeEach(() => {
		transport = {}
		for (const method of ["set", "timeout", "redirects", "accept", "query", "type", "send"]) {
			transport[method] = sinon.stub().returns(transport)
		}
		transport.end = callback => callback(null, { body: { ok: true } })
		get = sinon.stub(request, "get").returns(transport)
	})

	afterEach(() => get.restore())

	it("preserves frozen caller queries while authenticating the request", () => {
		const manager = new RequestManager(key, { baseUrl, baseUrl5, logger, promise: true })
		const qs = Object.freeze({ filter: "open", api_key: "caller-value" })
		const options = Object.freeze({ method: "GET", path: "/routes", qs, validationContext: null })
		return manager._makeRequest(options).then(result => {
			expect(result).to.deep.equal({ ok: true })
			expect(transport.query.firstCall.args[0]).to.deep.equal({ filter: "open", api_key: key })
			expect(qs).to.deep.equal({ filter: "open", api_key: "caller-value" })
		})
	})

	it("reuses frozen options for V5 and V4 calls without changing routing", done => {
		const manager = new RequestManager(key, { baseUrl, baseUrl5, logger })
		const qs = Object.freeze({ ids: [7, 9] })
		const options = Object.freeze({ method: "GET", path: "/routes", qs, indices: true, validationContext: null })
		manager._makeRequest5(options, (err, result) => {
			expect(err).to.equal(null)
			expect(result).to.deep.equal({ ok: true })
			expect(get.firstCall.args[0]).to.equal(baseUrl5 + "/routes")
			expect(transport.query.firstCall.args[0]).to.equal("ids%5B0%5D=7&ids%5B1%5D=9&api_key=" + key)
			expect(qs).not.to.have.property("api_key")
			expect(options).not.to.have.property("v5")
		})
		manager._makeRequest(options, err => {
			expect(err).to.equal(null)
			expect(get.secondCall.args[0]).to.equal(baseUrl + "/routes")
			done()
		})
	})

	it("preserves an explicit V5 flag when request validation throws", () => {
		const manager = new RequestManager(key, { baseUrl, baseUrl5, logger })
		const options = Object.freeze({ method: "GET", path: "/routes", v5: "caller-value" })
		expect(() => manager._makeRequest5(options)).to.throw(/validationContext/)
		expect(options.v5).to.equal("caller-value")
		expect(get.called).to.equal(false)
	})
})
