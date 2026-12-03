"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const sdk = require("../../dist")

describe(helper.toSuiteName(__filename), () => {
	const key = "1".repeat(32)
	const rules = Object.freeze({ condition: "AND", rules: Object.freeze([
		Object.freeze({ id: "address_1", field: "address_1", operator: "contains", value: "Main & First" }),
		Object.freeze({ condition: "OR", rules: Object.freeze([
			Object.freeze({ id: "address_city", field: "address_city", operator: "equal", value: "Boston" }),
		]) }),
	]), valid: true })
	const data = Object.freeze({ rules, fields: Object.freeze(["address_1", "address_id"]),
		order_by: Object.freeze([Object.freeze(["address_1", "asc"])]), offset: 0, limit: 50,
		bounding_box: Object.freeze({ top: 42, left: -72, bottom: 40, right: -70 }) })
	const fullReply = { results: [["Main & First", 123]], total: 1,
		fields: ["address_1", "address_id"], extra: { preserved: true } }
	let sent
	let response

	beforeEach(() => {
		sent = null
		response = fullReply
		for (const method of ["get", "post"]) {
			saMock[method]("*", req => {
				sent = req
				sent.method = method.toUpperCase()
				return { body: response, statusCode: 200, request: { url: req.url } }
			})
		}
	})
	afterEach(() => saMock.clearRoutes())

	function call(resource, method, args, promise) {
		if (promise) return resource[method](...args)
		return new Promise((resolve, reject) => {
			resource[method](...args, (err, result) => err ? reject(err) : resolve(result))
		})
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"
		for (const groups of [[], [{ group_id: "group-id", group_name: "Customers" }]]) {
			it(`lists ${groups.length} V5 groups with a full envelope in ${mode} mode`, async () => {
				const client = new sdk.Route4Me(key, { promise })
				response = { results: groups, extra: "retained" }
				const result = await call(client.AddressBookGroups, "listV5", [], promise)
				expect(result).to.deep.equal(response)
				expect(sent.method).to.equal("GET")
				expect(sent.url).to.equal("https://wh.route4me.com/modules/api/v5.0/address-book/groups")
				expect(sent.query).to.deep.equal({})
				expect(sent.headers.authorization).to.equal("Bearer " + key)
			})
		}

		for (const display of [undefined, "all", "routed", "unrouted"]) {
			it(`filters contacts with display ${display} in ${mode} mode without changing input or output`, async () => {
				const client = new sdk.Route4Me(key, { promise, baseUrl5: "https://example.invalid/modules" })
				const args = undefined === display ? [data] : [data, Object.freeze({ display })]
				const before = JSON.stringify(args)
				const result = await call(client.AddressBookGroups, "filterContacts", args, promise)
				expect(result).to.deep.equal(fullReply)
				expect(sent.method).to.equal("POST")
				expect(sent.url).to.equal("https://example.invalid/modules/api/v5.0/address-book/groups/filter/all")
				expect(sent.query).to.deep.equal(undefined === display ? {} : { display })
				expect(sent.headers.authorization).to.equal("Bearer " + key)
				expect(sent.headers["content-type"]).to.equal("application/json")
				expect(sent.body).to.deep.equal(data)
				expect(JSON.stringify(args)).to.equal(before)
			})
		}

		it(`preserves an empty contact response in ${mode} mode`, async () => {
			const client = new sdk.Route4Me(key, { promise })
			response = { results: [], total: 0, fields: ["address_1", "address_id"] }
			const result = await call(client.AddressBookGroups, "filterContacts", [data], promise)
			expect(result).to.deep.equal(response)
		})

		it(`rejects missing or malformed rule objects before sending in ${mode} mode`, async () => {
			const client = new sdk.Route4Me(key, { promise })
			for (const invalid of [undefined, null, [], "rules", {}, { rules: null }, { rules: [] }, { rules: "AND" }]) {
				let error
				try {
					await call(client.AddressBookGroups, "filterContacts", [invalid], promise)
				} catch (err) { error = err }
				expect(error).to.be.an.instanceof(sdk.Route4MeValidationError)
				expect(sent).to.equal(null)
			}
		})

		it(`rejects invalid display options before sending in ${mode} mode`, async () => {
			const client = new sdk.Route4Me(key, { promise })
			for (const options of ["routed", [], { display: "unknown" }, { display: null }, { display: 1 }]) {
				let error
				try {
					await call(client.AddressBookGroups, "filterContacts", [data, options], promise)
				} catch (err) { error = err }
				expect(error).to.be.an.instanceof(sdk.Route4MeValidationError)
				expect(sent).to.equal(null)
			}
		})
	}

	it("keeps the V4 list array, pagination and query authentication unchanged", async () => {
		const client = new sdk.Route4Me(key, { promise: true })
		response = []
		const result = await client.AddressBookGroups.list({ offset: 0, limit: 2 })
		expect(result).to.deep.equal([])
		helper.expectRequest(sent, "GET", client.baseUrl() + "/api.v4/address_book_group.php",
			{ offset: "0", limit: "2" }, null)
		expect(sent.headers).not.to.have.property("authorization")
	})
})
