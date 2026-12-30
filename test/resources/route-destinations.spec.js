"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const routeIds = Object.freeze(["241466F15515D67D3F951E2DA38DE76D", "36A7835F36D33B2A1F6C6C22503C0DA8"])
const columns = Object.freeze(["destination_alias", "destination_address"])

describe(helper.toSuiteName(__filename), () => {
	let client
	let req
	const response = { data: [{ id: 123 }], meta: { total: 1 } }

	beforeEach(() => {
		req = null
		client = new route4me.Route4Me(testApiKey, {
			promise: true,
			baseUrl: "https://v4.example.invalid",
			baseUrl5: "https://v5.example.invalid/modules",
		})
		saMock.clearRoutes()
		saMock.get("*", (r) => { req = r; return { body: response } })
		saMock.post("*", (r) => { req = r; return { body: response } })
		saMock.put("*", (r) => { req = r; return { body: response } })
	})

	afterEach(() => saMock.clearRoutes())

	const cases = [
		{
			name: "gets a destination by numeric ID",
			invoke: c => c.RouteDestinations.get(123),
			method: "GET",
			path: "/route-destinations/123",
		},
		{
			name: "keeps destination identifiers within one encoded path segment",
			invoke: c => c.RouteDestinations.get("A/B?C"),
			method: "GET",
			path: "/route-destinations/A%2FB%3FC",
		},
		{
			name: "looks up a destination using a label-code query",
			invoke: c => c.RouteDestinations.getByLabelCode("parcel & label"),
			method: "GET",
			path: "/route-destinations/sorting",
			query: { label_code: "parcel & label" },
		},
		{
			name: "gets columns for a specific configurator key",
			invoke: c => c.RouteDestinations.getColumns("route_columns_config_key"),
			method: "GET",
			path: "/route-destinations/columns",
			query: { columns_configurator_key: "route_columns_config_key" },
		},
		{
			name: "updates columns using the exact JSON request contract",
			invoke: c => c.RouteDestinations.updateColumns("route_columns_config_key", columns),
			method: "PUT",
			path: "/route-destinations/columns",
			body: { columns_configurator_key: "route_columns_config_key", order: columns },
		},
		{
			name: "gets bulk route custom data with route_ids in the JSON body",
			invoke: c => c.Routes.getBulkCustomData(routeIds),
			method: "POST",
			path: "/routes/custom-data/bulk",
			body: { route_ids: routeIds },
		},
		{
			name: "gets custom data keys without an extra payload",
			invoke: c => c.Routes.getCustomDataKeys(),
			method: "GET",
			path: "/routes/custom-data/keys",
		},
	]

	cases.forEach((tc) => {
		it(tc.name, () => tc.invoke(client).then((result) => {
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, tc.method, client.baseUrl5() + "/api/v5.0" + tc.path,
				tc.query || null, tc.body || null)
		}))
	})

	it("supports callbacks and preserves custom-data key arrays", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey)
		saMock.get("*", (r) => { req = r; return { body: ["customer_code", "warehouse"] } })
		callbackClient.Routes.getCustomDataKeys((err, keys) => {
			expect(err).is.null
			expect(keys).to.deep.equal(["customer_code", "warehouse"])
			saMock.get("*", (r) => { req = r; return { body: { order: columns } } })
			callbackClient.RouteDestinations.getColumns("route_columns_config_key", (columnErr, result) => {
				expect(columnErr).is.null
				expect(result).to.deep.equal({ order: columns })
				done()
			})
		})
	})

	it("propagates request failures through the promise API", () => {
		saMock.get("*", () => ({ status: 503, body: { error: "Unavailable" } }))
		return client.RouteDestinations.get(123).then(() => {
			throw new Error("Expected the failed request to reject")
		}, (err) => {
			expect(err).to.be.instanceOf(route4me.Route4MeApiError)
		})
	})

	const invalidCalls = [
		c => c.RouteDestinations.get(null),
		c => c.RouteDestinations.get(NaN),
		c => c.RouteDestinations.getByLabelCode(" "),
		c => c.RouteDestinations.getColumns(undefined),
		c => c.RouteDestinations.updateColumns("", []),
		c => c.RouteDestinations.updateColumns("columns", "invalid"),
		c => c.RouteDestinations.updateColumns("columns", [123]),
		c => c.Routes.getBulkCustomData([]),
		c => c.Routes.getBulkCustomData([null]),
	]
	invalidCalls.forEach((invoke, index) => {
		it(`rejects invalid required input without sending a request (${index})`, () =>
			invoke(client).then(() => {
				throw new Error("Expected validation to reject")
			}, (err) => {
				expect(err).to.be.instanceOf(route4me.Route4MeValidationError)
				expect(req).is.null
			}))
	})
})
