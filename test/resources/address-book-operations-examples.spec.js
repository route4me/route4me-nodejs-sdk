"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")

const v4 = "https://api.route4me.com/api.v4/address_book.php"
const v5 = "https://wh.route4me.com/modules/api/v5.0/address-book/addresses"
const filter = { selected_areas: [{ type: "circle", value: { center: { lat: 38, lng: -77 }, distance: 1000 } }] }
const data = { address_alias: "Receiving desk" }
const addresses = [{ address_1: "1 Main Street", address_alias: "Receiving desk", cached_lat: 38, cached_lng: -77 }]
const environment = {
	ROUTE4ME_API_KEY: "11111111111111111111111111111111",
	ROUTE4ME_ADDRESS_ID: "123",
	ROUTE4ME_ADDRESS_IDS: "123, 456",
	ROUTE4ME_TERRITORY_IDS: "territory-one, territory-two",
	ROUTE4ME_ADDRESS_QUERY: "Delivery",
	ROUTE4ME_ADDRESS_DISPLAY: "unrouted",
	ROUTE4ME_ADDRESS_DATA: JSON.stringify(data),
	ROUTE4ME_ADDRESSES: JSON.stringify(addresses),
	ROUTE4ME_ADDRESS_FILTER: JSON.stringify(filter),
	ROUTE4ME_ADDRESS_JOB_ID: "job-123",
	ROUTE4ME_OFFSET: "0",
	ROUTE4ME_LIMIT: "5",
	ROUTE4ME_CLUSTER_PRECISION: "7",
}
const fields = "address_id,address_alias,address_1"
const response = { results: [{ address_id: 123 }] }
const jobs = "https://wh.route4me.com/modules/api/v5.0/address-book/job-tracker"
const location = "/api/v5.0/address-book/job-tracker/status/job-123"
const cases = [
	["AddressBook/get-contacts", "GET", v4, { address_id: "" }, null],
	["AddressBook/get-paginated-contacts", "GET", v4, { address_id: "123,456", offset: "0", limit: "5", display: "unrouted" }, null],
	["AddressBook/get-routed-contacts", "GET", v4, { address_id: "", offset: "0", limit: "5", display: "routed" }, null],
	["AddressBook/search-contacts", "GET", v4, { query: "Delivery", offset: "0", limit: "5", fields, display: "unrouted" }, null],
	["AddressBook/update-contact", "PUT", v4, null, { address_alias: "Receiving desk", address_id: 123 }],
	["AddressBook/delete-contacts", "DELETE", v4, null, { address_ids: ["123", "456"] }],
	["AddressBookV5/batch-create-addresses", "POST", v5 + "/batch-create", null, { data: addresses }],
	["AddressBookV5/get-addresses", "GET", v5 + "/index/all", { offset: "0", limit: "5", query: "Delivery", display: "unrouted", fields }, null],
	["AddressBookV5/get-addresses-by-ids", "POST", v5 + "/show", null, { address_ids: [123, 456] }],
	["AddressBookV5/get-depot-addresses", "GET", v5 + "/depots", null, null],
	["AddressBookV5/update-address", "PUT", v5 + "/123", null, data],
	["AddressBookV5/batch-update-addresses", "PUT", v5 + "/batch-update", null, { address_alias: "Receiving desk", address_ids: [123, 456] }],
	["AddressBookV5/update-addresses-by-areas", "PUT", v5 + "/update-by-areas", null, { filter, data }],
	["AddressBookV5/delete-addresses-by-ids", "DELETE", v5 + "/delete", null, { address_ids: [123, 456] }, "delete"],
	["AddressBookV5/delete-addresses-by-areas", "DELETE", v5 + "/delete-by-areas", null, { filter }, "delete"],
	["AddressBookV5/export-addresses-by-ids", "POST", v5 + "/export", null, { ids: [123, 456] }, "export"],
	["AddressBookV5/export-addresses-by-area-ids", "POST", v5 + "/export-by-area-ids", null, { territory_ids: ["territory-one", "territory-two"] }, "export"],
	["AddressBookV5/export-addresses-by-areas", "POST", v5 + "/export-by-areas", null, { filter }, "export"],
	["AddressBookV5/get-address-clusters", "GET", v5 + "/index/clustering", { query: "Delivery", display: "unrouted" }, null],
	["AddressBookV5/get-address-clusters-by-payload", "POST", v5 + "/index/clustering", null, { filter: { query: "Delivery" }, clustering: { precision: 7 } }],
	["AddressBookV5/get-address-custom-fields", "GET", v5 + "/custom-fields", null, null],
	["AddressBookV5/get-address-job-result", "GET", jobs + "/result/job-123", null, null, "job"],
]

function main(filename) {
	return require("../../examples/" + filename)
}

describe("remaining standalone Address Book examples", () => {
	let requests
	let statusCode

	beforeEach(() => {
		requests = []
		statusCode = 200
		;[["get", "GET"], ["post", "POST"], ["put", "PUT"], ["del", "DELETE"]].forEach(([registration, method]) => {
			saMock[registration]("*", (req) => {
				req.method = method
				requests.push(req)
				return { body: response, statusCode, headers: { "x-job-id": "job-123", location } }
			})
		})
	})

	afterEach(() => saMock.clearRoutes())

	it("reports a safe precision error before making a request", async () => {
		const common = require("../../examples/AddressBookV5/common")
		const output = require("sinon").stub(console, "error")
		const previous = process.exitCode
		try {
			await common.run(() => main("AddressBookV5/get-address-clusters-by-payload")({ ROUTE4ME_CLUSTER_PRECISION: "13" }))
			expect(output.firstCall.args[0]).to.equal("ROUTE4ME_CLUSTER_PRECISION must be between 1 and 12")
			expect(requests).to.have.length(0)
		} finally {
			output.restore()
			process.exitCode = previous
		}
	})

	it("imports all 22 examples without requesting or changing contacts", () => {
		cases.forEach(([filename]) => expect(typeof main(filename)).to.equal("function"))
		expect(requests).to.have.length(0)
	})

	cases.forEach(([filename, method, url, query, body, wrapper]) => {
		it(filename + " uses the existing SDK request and preserves its result", () => {
			if ("delete" === wrapper || "export" === wrapper) statusCode = 202
			const original = Object.assign({}, environment)
			return main(filename)(environment).then((result) => {
				expect(requests).to.have.length(1)
				// Compare JSON as transmitted; undefined optional filenames are omitted.
				const req = Object.assign({}, requests[0], { body: JSON.parse(JSON.stringify(requests[0].body)) })
				if (wrapper === "job") {
					expect(req.method).to.equal(method)
					expect(req.url).to.equal(url)
					expect(req.query).to.deep.equal({})
				} else {
					helper.expectRequest(req, method, url, query, body)
					expect(req.query.api_key).to.equal(environment.ROUTE4ME_API_KEY)
				}
				const expected = wrapper && wrapper !== "job" ? { data: response, status: statusCode } : response
				if ("delete" === wrapper) expected.jobId = "job-123"
				if ("delete" === wrapper || "export" === wrapper) expected.location = location
				expect(result).to.deep.equal(expected)
				expect(environment).to.deep.equal(original)
			})
		})
	})

	it("lists one small legacy page without IDs and uses the server's all display default", () => {
		return main("AddressBook/get-paginated-contacts")({ ROUTE4ME_API_KEY: environment.ROUTE4ME_API_KEY }).then(() => {
			helper.expectRequest(requests[0], "GET", v4, { address_id: "", offset: "0", limit: "10" }, null)
		})
	})

	it("maps the legacy search display choices through the existing routed boolean", async () => {
		for (const selected of ["all", "routed", "unrouted"]) {
			await main("AddressBook/search-contacts")(Object.assign({}, environment, { ROUTE4ME_ADDRESS_DISPLAY: selected }))
			const query = { query: "Delivery", offset: "0", limit: "5", fields }
			if ("all" !== selected) query.display = selected
			helper.expectRequest(requests[requests.length - 1], "GET", v4, query, null)
		}
	})

	it("encodes the job ID as one path segment without sending a second request", () => {
		return main("AddressBookV5/get-address-job-result")(Object.assign({}, environment, { ROUTE4ME_ADDRESS_JOB_ID: "job/123?part=1" })).then(() => {
			expect(requests).to.have.length(1)
			expect(requests[0].url).to.equal(jobs + "/result/job%2F123%3Fpart%3D1")
		})
	})

	it("uses the caller's explicit IDs for a batch update even if the data contains IDs", () => {
		const settings = Object.assign({}, environment, { ROUTE4ME_ADDRESS_DATA: JSON.stringify({ address_ids: [999], address_alias: "Receiving desk" }) })
		return main("AddressBookV5/batch-update-addresses")(settings).then(() => {
			expect(requests[0].body.address_ids).to.deep.equal([123, 456])
		})
	})

	it("requires credentials in every example", async () => {
		for (const [filename] of cases) {
			await main(filename)(Object.assign({}, environment, { ROUTE4ME_API_KEY: "" })).then(() => {
				throw new Error("Expected missing key")
			}, (error) => expect(error.message).to.equal("Set ROUTE4ME_API_KEY"))
		}
		expect(requests).to.have.length(0)
	})

	const invalidInputs = [
		["AddressBook/delete-contacts", "ROUTE4ME_ADDRESS_IDS", ["", "123,", "1.5", "-1", "0", "9007199254740992"]],
		["AddressBookV5/delete-addresses-by-ids", "ROUTE4ME_ADDRESS_IDS", ["", ",123", "not-an-id"]],
		["AddressBookV5/update-address", "ROUTE4ME_ADDRESS_ID", [undefined, "", "-1", "0", "1.5"]],
		["AddressBookV5/update-address", "ROUTE4ME_ADDRESS_DATA", [undefined, "private invalid payload", "{}", "null", "[]"]],
		["AddressBookV5/batch-create-addresses", "ROUTE4ME_ADDRESSES", [undefined, "[]", "{}", "[null]", "[{}]"]],
		["AddressBookV5/batch-update-addresses", "ROUTE4ME_ADDRESS_IDS", [undefined, ""]],
		["AddressBookV5/export-addresses-by-area-ids", "ROUTE4ME_TERRITORY_IDS", [undefined, "", "one,"]],
		["AddressBookV5/get-addresses", "ROUTE4ME_LIMIT", ["0", "-1", "invalid"]],
		["AddressBook/search-contacts", "ROUTE4ME_ADDRESS_DISPLAY", ["", "invalid"]],
		["AddressBookV5/get-address-clusters-by-payload", "ROUTE4ME_CLUSTER_PRECISION", ["0", "13", "1.5"]],
		["AddressBookV5/get-address-job-result", "ROUTE4ME_ADDRESS_JOB_ID", [undefined, "", ".", ".."]],
	]
	invalidInputs.forEach(([filename, setting, values]) => {
		it(filename + " rejects invalid " + setting + " before requesting", async () => {
			for (const value of values) {
				await main(filename)(Object.assign({}, environment, { [setting]: value })).then(() => {
					throw new Error("Expected invalid input")
				}, (error) => {
					expect(error.message).to.contain(setting)
					expect(error.message).not.to.contain("private invalid payload")
				})
			}
			expect(requests).to.have.length(0)
		})
	})

	;["update", "delete", "export"].forEach((operation) => {
		it(operation + " by area requires a caller-supplied nonempty area selection", async () => {
			for (const filterText of [undefined, "{}", '{"query":"Delivery"}', '{"selected_areas":[]}', '{"selected_areas":[{}]}']) {
				await main("AddressBookV5/" + operation + "-addresses-by-areas")(Object.assign({}, environment, {
					ROUTE4ME_ADDRESS_FILTER: filterText,
				})).then(() => {
					throw new Error("Expected missing area selection")
				}, (error) => expect(error.message).to.contain("ROUTE4ME_ADDRESS_FILTER"))
			}
			expect(requests).to.have.length(0)
		})
	})
})

