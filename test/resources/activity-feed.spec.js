"use strict"

const request = require("superagent")
const saMock  = require("superagent-mocker")(request)

const helper  = require("./../helper")

const route4me = require("./../../dist")

const testApiKey = "11111111111111111111111111111111"

describe("Package activity types", () => {
	it("provides named wire values before a client is constructed", () => {
		const types = route4me.ActivityTypeEnum
		expect(types.MarkDestinationVisited).to.equal("mark-destination-visited")
		expect(types.UserMessage).to.equal("user_message")
		expect(types.Undefined).to.equal("")
	})

	it("exposes the same enumeration through the constructor and legacy instance getter", () => {
		const client = route4me(testApiKey)
		expect(route4me.Route4Me.ActivityTypeEnum).to.equal(route4me.ActivityTypeEnum)
		expect(client.ActivityFeed.ActivityTypeEnum).to.equal(route4me.ActivityTypeEnum)
	})
})

describe(helper.toSuiteName(__filename), () => {
	describe("SDK methods", () => {
		const route4meClient = new route4me.Route4Me(testApiKey)
		const resource = route4meClient.ActivityFeed
		let req

		describe("getactivities_example", () => {
			afterEach(() => saMock.clearRoutes())

			it("sends activity filters in the GET query", (done) => {
				saMock.get("*", (r) => {
					req = r
					req.method = "GET"
					return { body: {} }
				})
				resource.getactivities_example(Object.freeze({ limit: 10, offset: 5 }), (err) => {
					expect(err).not.exist
					helper.expectRequest(req, "GET", route4meClient.baseUrl() + "/api/get_activities.php",
						{ limit: "10", offset: "5" }, null)
					done()
				})
			})
		})

		describe("ActivityTypeEnum", () => {
			it("should be a member", () => {
				expect(resource).have.property("ActivityTypeEnum")
			})

			it("should be an object", () => {
				expect(resource.ActivityTypeEnum).to.be.an("object")
			})

			it("should contain several items", () => {
				expect(resource.ActivityTypeEnum)
					.have.property("MarkDestinationDeparted", "mark-destination-departed")
				expect(resource.ActivityTypeEnum)
					.have.property("MarkDestinationVisited", "mark-destination-visited")
			})
		})

		describe("create", () => {
			beforeEach(() => {
				saMock.post("*",  (r) => {
					req = r
					req.method = "POST"
					return { body: { "status": true } }
				})
			})

			afterEach(() => {
				saMock.clearRoutes()
			})

			it("should call route4me", (done) => {
				const data = {
					routeId: "5C15E83A4BE005BCD1537955D28D51D7",
					message: "test message",
				}

				resource.create(data, (err, res) => {
					expect(err).not.exist
					expect(res).exist
					helper.expectRequest(req,
						"POST", 
						route4meClient.baseUrl() + "/api.v4/activity_feed.php",
						{},
						{
							"activity_type": "user_message",
							"activity_message": "test message",
							"route_id": "5C15E83A4BE005BCD1537955D28D51D7",
						}
					)
					done()
				})
			})
		})

		describe("list", () => {
			beforeEach(() => {
				saMock.get("*",  (r) => {
					req = r
					req.method = "GET"
					return { body: {} }
				})
			})

			afterEach(() => {
				saMock.clearRoutes()
			})

			describe("3 arguments are passed", () => {
				const criteria = {
					routeId: "5C15E83A4BE005BCD1537955D28D51D7",
				}

				const options = {
					includeTeamActivities: true,
					limit: 10,
				}
				it("should call route4me", (done) => {
					resource.list(criteria, options, (err, res) => {
						expect(err).not.exist
						expect(res).exist
						helper.expectRequest(req,
							"GET",
							route4meClient.baseUrl() + "/api/get_activities.php",
							{
								"route_id": "5C15E83A4BE005BCD1537955D28D51D7",

								"team": "true",
								"limit": "10",
							},
							null
						)
						done()
					})
				})
			})

			describe("3 arguments, but options are undefined", () => {
				const criteria = {
					routeId: "5C15E83A4BE005BCD1537955D28D51D7",
				}

				it("should call route4me", (done) => {
					resource.list(criteria, undefined, (err, res) => {
						expect(err).not.exist
						expect(res).exist
						helper.expectRequest(req,
							"GET",
							route4meClient.baseUrl() + "/api/get_activities.php",
							{
								"route_id": "5C15E83A4BE005BCD1537955D28D51D7",
							},
							null
						)
						done()
					})
				})
			})

			describe("3 arguments, with 'offset' among options", () => {
				const options = {
					includeTeamActivities: false,
					offset: 743,
				}

				it("with undefined criteria should call route4me", (done) => {
					resource.list(undefined, options, (err, res) => {
						expect(err).not.exist
						expect(res).exist
						helper.expectRequest(req,
							"GET",
							route4meClient.baseUrl() + "/api/get_activities.php",
							{
								"offset": "743",
							},
							null
						)
						done()
					})
				})
			})

			describe("2 arguments, no options, but with callback", () => {
				const criteria = {
					routeId: "5C15E83A4BE005BCD1537955D28D51D7",
				}

				it("should call route4me", (done) => {
					resource.list(criteria, (err, res) => {
						expect(err).not.exist
						expect(res).exist
						helper.expectRequest(req,
							"GET",
							route4meClient.baseUrl() + "/api/get_activities.php",
							{
								"route_id": "5C15E83A4BE005BCD1537955D28D51D7",
							},
							null
						)
						done()
					})
				})
			})

			it("with text criteria should call route4me", (done) => {
				resource.list("RouteOptimized", (err, res) => {
					expect(err).not.exist
					expect(res).exist
					helper.expectRequest(req,
						"GET",
						route4meClient.baseUrl() + "/api/get_activities.php",
						{
							"activity_type": "route-optimized",
						},
						null
					)
					done()
				})
			})

			it("with undefined criteria should call route4me", (done) => {
				resource.list(undefined, (err, res) => {
					expect(err).not.exist
					expect(res).exist
					helper.expectRequest(req,
						"GET",
						route4meClient.baseUrl() + "/api/get_activities.php",
						{
						},
						null
					)
					done()
				})
			})
		})
	})
})
