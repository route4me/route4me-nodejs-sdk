"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	const client = new route4me.Route4Me(testApiKey)
	const resource = client.AddressBookGroups
	const groupPath = "/api.v4/address_book_group.php"
	const group = { group_id: "group-id", group_name: "Customers" }
	const filter = Object.freeze({ condition: "AND", rules: Object.freeze([]) })
	const data = Object.freeze({ group_name: "Customers", group_color: "92e1c0", filter })
	const pagination = Object.freeze({ offset: 0, limit: 10 })
	const search = Object.freeze({ fields: Object.freeze(["address_id"]), offset: 0,
		limit: 10, filter: Object.freeze({ query: "Louisville", display: "all" }) })
	let req
	let response

	beforeEach(() => {
		req = null
		response = group
		const methods = ["get", "post", "put", "del"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = "del" === method ? "DELETE" : method.toUpperCase()
				return { body: response, statusCode: 200, request: { url: r.url } }
			})
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	const cases = [
		{ name: "create", args: [data], method: "POST", path: groupPath, body: data },
		{ name: "get", args: ["group-id"], method: "GET", path: groupPath,
			query: { group_id: "group-id" } },
		{ name: "list", args: [pagination], method: "GET", path: groupPath,
			query: {}, response: [group] },
		{ name: "update", args: ["group-id", data], method: "PUT", path: groupPath,
			body: Object.assign({}, data, { group_id: "group-id" }) },
		{ name: "remove", args: ["group-id"], method: "DELETE", path: groupPath,
			body: { group_id: "group-id" }, response: { status: true } },
		{ name: "search", args: [search, Object.freeze({ app_version: 835 })], method: "POST",
			path: "/api.v4/address_book.php", query: { app_version: "835" },
			body: search, response: { results: [[123]], total: 1 } },
		{ name: "getContacts", args: ["group-id", Object.freeze({ fields: ["address_1"] })],
			method: "POST", path: "/api/address_book/get_search_group_addresses.php",
			body: { group_id: "group-id", fields: ["address_id"] },
			response: { results: [[123]], total: 0 } },
	]

	cases.forEach((tc) => {
		it(`${tc.name} sends the documented request without mutating caller data`, (done) => {
			response = tc.response || group
			const before = JSON.stringify(tc.args)
			resource[tc.name](...tc.args, (err, result) => {
				expect(err).not.exist
				expect(result).to.deep.equal(response)
				helper.expectRequest(req, tc.method, client.baseUrl() + tc.path,
					tc.query || {}, tc.body || null)
				expect(JSON.stringify(tc.args)).to.equal(before)
				done()
			})
		})
	})

	it("lists groups with a callback and no pagination", (done) => {
		response = []
		resource.list((err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal([])
			helper.expectRequest(req, "GET", client.baseUrl() + groupPath, {}, null)
			done()
		})
	})

	it("blocks a filterless search before it can create a contact", (done) => {
		resource.search({ fields: ["address_id"] }, (err) => {
			expect(err.message).to.contain("filter")
			expect(req).to.be.null
			done()
		})
	})

	it("searches with a callback and no app version", (done) => {
		response = { results: [], total: 0 }
		resource.search(search, (err) => {
			expect(err).not.exist
			helper.expectRequest(req, "POST", client.baseUrl() + "/api.v4/address_book.php", {}, search)
			done()
		})
	})

	it("gets contacts with a callback and no field projection", (done) => {
		response = { results: [], total: 0 }
		resource.getContacts("group-id", (err) => {
			expect(err).not.exist
			helper.expectRequest(req, "POST",
				client.baseUrl() + "/api/address_book/get_search_group_addresses.php",
				{}, { group_id: "group-id", fields: ["address_id"] })
			done()
		})
	})

	it("uses the explicit update ID while preserving the supplied group", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		const input = Object.freeze({ group_id: "other-id", group_name: "Renamed" })
		const result = await promiseClient.AddressBookGroups.update("group-id", input)
		expect(result).to.deep.equal(group)
		helper.expectRequest(req, "PUT", client.baseUrl() + groupPath, {},
			{ group_id: "group-id", group_name: "Renamed" })
		expect(input.group_id).to.equal("other-id")
	})

	it("supports listing groups without options in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response = [group]
		const result = await promiseClient.AddressBookGroups.list()
		expect(result).to.deep.equal([group])
		helper.expectRequest(req, "GET", client.baseUrl() + groupPath, {}, null)
	})

	it("reports a failed removal through the callback", (done) => {
		response = { status: false }
		resource.remove("group-id", (err, result) => {
			expect(err).to.be.an.instanceof(route4me.Route4MeApiError)
			expect(result).to.equal(undefined)
			done()
		})
	})

	it("rejects a malformed group response in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response = {}
		let error
		try {
			await promiseClient.AddressBookGroups.get("group-id")
		} catch (err) {
			error = err
		}
		expect(error).to.be.an.instanceof(route4me.Route4MeValidationError)
	})
})
