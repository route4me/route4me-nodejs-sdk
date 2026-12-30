"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const path = "/api.v4/note_custom_types.php"
const data = Object.freeze({ type: "Delivery condition", values: Object.freeze(["Received", "Damaged"]), note_custom_field_type: 1 })
const types = [{ note_custom_type_id: 123, note_custom_type: "Delivery condition" }]
const operations = [
	{ method: "createCustomTypeV4", args: [data], verb: "POST", body: data, response: { result: "OK", affected: 1 } },
	{ method: "listCustomTypesV4", args: [], verb: "GET", response: types },
	{ method: "removeCustomTypeV4", args: [123], verb: "DELETE", body: { id: 123 }, response: { result: "OK", affected: 0 } },
]

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client

	beforeEach(() => {
		req = null
		status = 200
		response = types
		client = new Route4Me(apiKey, { promise: true })
		saMock.clearRoutes()
		;["get", "post", "del"].forEach((method) => {
			saMock[method]("*", (r) => { req = r; return { status, body: response } })
		})
	})

	afterEach(() => saMock.clearRoutes())

	operations.forEach((operation) => {
		it(`${operation.method} uses V4 query authentication and exact JSON fields`, () => {
			response = operation.response
			return client.Notes[operation.method](...operation.args).then((result) => {
				expect(result).to.deep.equal(operation.response)
				helper.expectRequest(req, operation.verb, client.baseUrl() + path, {}, operation.body || null)
				expect(req.query.api_key).to.equal(apiKey)
				expect(req.headers).not.to.have.property("authorization")
			})
		})

		it(`${operation.method} supports callbacks`, (done) => {
			response = operation.response
			const callbackClient = new Route4Me(apiKey)
			callbackClient.Notes[operation.method](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(operation.response)
				helper.expectRequest(req, operation.verb, callbackClient.baseUrl() + path, {}, operation.body || null)
				done()
			})
		})

		it(`${operation.method} propagates API failures`, () => {
			status = 500
			response = { result: "ERROR" }
			return client.Notes[operation.method](...operation.args).then(() => {
				throw new Error("Expected failed request to reject")
			}, (err) => expect(err).to.be.instanceOf(Route4MeApiError))
		})
	})

	it("preserves the alternative list envelope and extra response metadata", () => {
		response = { data: types, total: 1 }
		return client.Notes.listCustomTypesV4().then((result) => expect(result).to.deep.equal(response))
	})

	it("uses the configured V4 base URL without changing caller data", () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl: "https://example.invalid" })
		return client.Notes.createCustomTypeV4(data).then(() => {
			helper.expectRequest(req, "POST", "https://example.invalid" + path, {}, data)
			expect(data).not.to.have.property("api_key")
			expect(data.values).to.deep.equal(["Received", "Damaged"])
		})
	})

	for (const kind of [2, 3, 4]) {
		it("accepts omitted and empty choices for field type " + kind, async () => {
			for (const input of [{ type: "Example", note_custom_field_type: kind },
				{ type: "Example", note_custom_field_type: kind, values: [] }]) {
				await client.Notes.createCustomTypeV4(Object.freeze(input))
				helper.expectRequest(req, "POST", client.baseUrl() + path, {}, input)
			}
		})
	}

	it("requires a type and select choices, and an explicit positive deletion ID", () => {
		;[null, undefined, {}, { type: "Example", values: [] }, { values: ["Value"] }].forEach((invalid) => {
			expect(() => client.Notes.createCustomTypeV4(invalid)).to.throw(Route4MeError)
		})
		;[undefined, null, 0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1].forEach((id) => {
			expect(() => client.Notes.removeCustomTypeV4(id)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	it("preserves existing route-note creation", () =>
		client.Notes.create({ routeId: "route-123", note: "Existing note" }).then(() => {
			expect(req.url).to.equal(client.baseUrl() + "/actions/addRouteNotes.php")
			expect(req.query.api_key).to.equal(apiKey)
		}))

	it("imports examples without requests and forwards explicit type selections", () => {
		const examples = require("../../code-examples/note-custom-types-v4")
		expect(req).to.be.null
		return examples.create(client, "Condition", ["Received"]).then(() => {
			helper.expectRequest(req, "POST", client.baseUrl() + path, {}, { type: "Condition", values: ["Received"] })
			return examples.list(client)
		}).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl() + path, {}, null)
			return examples.remove(client, 123)
		}).then(() => helper.expectRequest(req, "DELETE", client.baseUrl() + path, {}, { id: 123 }))
	})
})
