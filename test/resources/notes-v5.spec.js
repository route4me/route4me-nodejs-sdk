"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const root = "/api/v5.0/notes"
const note = Object.freeze({ note_id: 123, note_uuid: "note-uuid", contents: "Delivered", lat: 0, lng: 0 })
const data = Object.freeze({ route_id: "route-123", address_id: 456, strNoteContents: "Delivered",
	strUpdateType: "dropoff", dev_lat: 0, dev_lng: 0, remote_speed: 0,
	custom_note_type: Object.freeze({ "12": "value" }), utc_time: 0 })
const update = Object.freeze({ strNoteContents: "Updated", custom_note_type: Object.freeze({ "12": "updated" }) })
const bulk = Object.freeze({ notes: Object.freeze([data]), device_type: "web" })
const page = { data: [note], total: 6, current_page: 2, last_page: 2, per_page: 5 }
const operations = [
	{ method: "create", args: [data], verb: "POST", path: "", body: data, response: note },
	{ method: "get", args: [123], verb: "GET", path: "/123", response: note },
	{ method: "update", args: ["note-uuid", update], verb: "POST", path: "/note-uuid", body: update, response: note },
	{ method: "remove", args: [123], verb: "DELETE", path: "/123", response: { status: true, note_id: 123 } },
	{ method: "listByRoute", args: ["route-123", Object.freeze({ page: 2, per_page: 5 })], verb: "GET",
		path: "/route/route-123", query: { page: "2", per_page: "5" }, response: page },
	{ method: "listByDestination", args: [456], verb: "GET", path: "/destination/456", response: page },
	{ method: "bulkCreate", args: [bulk], verb: "POST", path: "/bulk-create", body: bulk,
		response: { status: true, async: false } },
]

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client

	beforeEach(() => {
		req = null
		status = 200
		response = note
		client = new Route4Me(apiKey, { promise: true })
		saMock.clearRoutes()
		;["get", "post", "del"].forEach((method) => {
			saMock[method]("*", (r) => { req = r; return { status, body: response } })
		})
	})

	afterEach(() => saMock.clearRoutes())

	function expectNoteRequest(operation, host) {
		expect(req.method).to.equal(operation.verb)
		expect(req.url).to.equal((host || client.baseUrl5()) + root + operation.path)
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal(operation.query || {})
		expect(req.body).to.deep.equal(operation.body || null)
	}

	operations.forEach((operation) => {
		it(`${operation.method} uses the documented path and preserves the full response`, () => {
			response = operation.response
			return client.NotesV5[operation.method](...operation.args).then((result) => {
				expect(result).to.deep.equal(operation.response)
				expectNoteRequest(operation)
			})
		})

		it(`${operation.method} supports callbacks`, (done) => {
			response = operation.response
			const callbackClient = new Route4Me(apiKey)
			callbackClient.NotesV5[operation.method](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(operation.response)
				expectNoteRequest(operation)
				done()
			})
		})

		it(`${operation.method} propagates HTTP errors`, () => {
			status = 503
			response = { message: "Unavailable" }
			return client.NotesV5[operation.method](...operation.args).then(() => {
				throw new Error("Expected failed request to reject")
			}, (err) => expect(err).to.be.instanceOf(Route4MeApiError))
		})
	})

	it("encodes a note ID on the configured V5 host", () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.NotesV5.get("note/one?#").then(() => {
			expectNoteRequest({ verb: "GET", path: "/note%2Fone%3F%23" }, "https://example.invalid/modules")
		})
	})

	it("sends destination pagination without mutating options and omits null pagination", () => {
		const options = Object.freeze({ page: 1, per_page: 20 })
		return client.NotesV5.listByDestination("destination-uuid", options).then(() => {
			expectNoteRequest({ verb: "GET", path: "/destination/destination-uuid", query: { page: "1", per_page: "20" } })
			expect(options).not.to.have.property("api_key")
			return client.NotesV5.listByRoute("route-123", { page: null, per_page: undefined })
		}).then(() => expectNoteRequest({ verb: "GET", path: "/route/route-123" }))
	})

	it("rejects invalid pagination before sending either list request", () => {
		;[{ page: 0 }, { per_page: -1 }, { page: 1.5 }, { per_page: "20" }].forEach((options) => {
			expect(() => client.NotesV5.listByRoute("route-123", options)).to.throw(Route4MeError)
			expect(() => client.NotesV5.listByDestination(456, options)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	it("requires target IDs for reads, updates, deletion and lists", () => {
		;[undefined, null, "", " ", ".", "..", NaN].forEach((id) => {
			expect(() => client.NotesV5.get(id)).to.throw(Route4MeError)
			expect(() => client.NotesV5.update(id, update)).to.throw(Route4MeError)
			expect(() => client.NotesV5.remove(id)).to.throw(Route4MeError)
			expect(() => client.NotesV5.listByRoute(id)).to.throw(Route4MeError)
			expect(() => client.NotesV5.listByDestination(id)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	it("requires complete new notes and a nonempty bulk request", () => {
		;[undefined, null, {}, { route_id: "route-123" }, { strNoteContents: "Text" }].forEach((invalid) => {
			expect(() => client.NotesV5.create(invalid)).to.throw(Route4MeError)
			expect(() => client.NotesV5.bulkCreate({ notes: [invalid] })).to.throw(Route4MeError)
		})
		;[undefined, {}, { notes: [] }, { notes: new Array(1) }].forEach((invalid) => {
			expect(() => client.NotesV5.bulkCreate(invalid)).to.throw(Route4MeError)
		})
		for (const invalid of [null, {}, { strNoteContents: " " }]) {
			expect(() => client.NotesV5.update(123, invalid)).to.throw(Route4MeError)
		}
		expect(req).to.be.null
	})

	it("preserves the existing route-note request and its query authentication", () =>
		client.Notes.create({ routeId: "route-123", note: "Existing note" }).then(() => {
			expect(req.url).to.equal(client.baseUrl() + "/actions/addRouteNotes.php")
			expect(req.query.api_key).to.equal(apiKey)
			expect(req.headers).not.to.have.property("authorization")
		}))

	it("retains the activity and device types on update", async () => {
		response = { data: { activity_type: "dropoff", device_type: "web" } }
		await require("../../code-examples/notes-v5").update(client, 123, "Changed")
		expect(req.body).to.deep.equal({ strNoteContents: "Changed", strUpdateType: "dropoff", device_type: "web" })
	})

	it("omits empty metadata in callback mode", done => {
		response = { activity_type: "", device_type: null }
		require("../../code-examples/notes-v5").update(new Route4Me(apiKey), 123, "Changed", err => {
			expect(err).to.be.null
			expect(req.body).to.deep.equal({ strNoteContents: "Changed" })
			done()
		})
	})

	it("imports all examples without requests and forwards caller-selected targets", () => {
		const examples = require("../../code-examples/notes-v5")
		expect(req).to.be.null
		const calls = [
			["create", ["route-123", "Example text"], "POST", ""],
			["get", [123], "GET", "/123"],
			["update", [123, "Updated text"], "POST", "/123"],
			["remove", [123], "DELETE", "/123"],
			["listByRoute", ["route-123"], "GET", "/route/route-123"],
			["listByDestination", [456], "GET", "/destination/456"],
			["bulkCreate", [[data]], "POST", "/bulk-create"],
		]
		return calls.reduce((promise, call) => promise.then(() =>
			examples[call[0]](client, ...call[1]).then(() => {
				expect(req.method).to.equal(call[2])
				expect(req.url).to.equal(client.baseUrl5() + root + call[3])
			})), Promise.resolve())
	})
})
