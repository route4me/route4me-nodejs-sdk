"use strict"

const debug           = require("debug")("route4me")

const utils           = require("./../utils")
const errors          = require("./../errors")

class CustomInternalPostProcessing {
	/**
	 * Handle `duplicate` output
	 *
	 * @private
	 *
	 * @example <caption>Expected input</caption>
	 * Sample = {
	 * 	"optimization_problem_id":"672998C4269918AFF461E5A691BAB8D0",
	 * 	"success":true
	 * }
	 *
	 * @param  {Object} data - Internal
	 * @param  {Object} ctx  - Internal
	 * @param  {Object} res  - Internal
	 * @return {string}      - The ID of duplicate
	 */
	static duplicate(data, ctx, res) {
		if (
			!data
			|| "boolean" !== typeof data["success"]
			|| "string" !== typeof data["optimization_problem_id"]
		) {
			return new errors.Route4MeValidationError("Invalid response", data)
		}

		if (true === data["success"]) {
			return data["optimization_problem_id"]
		}

		// TODO: parse real error
		return new errors.Route4MeApiError("Failed", res)
	}

	static pullAddress(data, ctx, res) {
		if (
			!data
			|| "boolean" !== typeof data["success"]
		) {
			return new errors.Route4MeValidationError("Invalid response", data)
		}

		if (true === data["success"]) {
			return true
		}

		// TODO: parse real error
		return new errors.Route4MeApiError("Failed", res)
	}

	/**
	 * merge post-processor
	 *
	 * @private
	 *
	 * @example
	 * Sample = {
	 * 	"optimization_problem_id":"672998C4269918AFF461E5A691BAB8D0",
	 * 	"success":true
	 * }
	 *
	 * @param  {Object} data - Internal
	 * @param  {Object} ctx  - Internal
	 * @param  {Object} res  - Internal
	 * @return {string}      - The ID of merged Route
	 */
	static merge(data, ctx, res) {
		return CustomInternalPostProcessing.duplicate(data, ctx, res)
	}

	/**
	 * unlinkAddress
	 *
	 * @private
	 *
	 * @example
	 * Sample = {
	 * 	"deleted":true
	 * }
	 *
	 * @param  {Object} data - Internal
	 * @param  {Object} ctx  - Internal
	 * @param  {Object} res  - Internal
	 * @return {boolean}     - Success
	 */
	static unlinkAddress(data, ctx, res) {
		if (!data || "boolean" !== typeof data.deleted) {
			return new errors.Route4MeValidationError("Invalid response", data)
		}

		if (true === data.deleted) {
			return true
		}

		// TODO: parse real error
		return new errors.Route4MeApiError("Failed", res)
	}
}

// ===================================

/**
 * Routes facility
 *
 * @category Routes
 */
class Routes {
	/**
	 * Constructor
	 *
	 * @see {@link https://route4me.io/docs/#routes}
	 * @since 0.1.8
	 * @private
	 *
	 * @param  {RequestManager} requestManager - Request Manager
	 * @return {Routes}                        - Routes facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Get a single route.
	 *
	 * @see {@link https://route4me.io/docs/#get-a-route}
	 * @see {@link https://route4me.io/docs/#get-route-tracking-data}
	 * @tag Routes
	 * @tag Tracking
	 * @since 0.1.8
	 *
	 * @param {string}  id       - Route ID
	 * @param {Object} [options] - Options
	 * @param {boolean} [options.includeTracking]    - if `true` - the route tracking data
	 * will be included into the response.
	 * See also {@link https://route4me.io/docs/#get-route-tracking-data}
	 * @param {boolean} [options.includeDirections]  - if `true` - returns directions
	 * @param {boolean} [options.includeRoutePath]   - if `true` - include route path
	 * @param {boolean} [options.compressPathPoints] - if `true` - the path points in
	 * the response will be compressed
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	*/
	get(id, options, callback) {
		let opt = options
		let cb = callback

		if (cb === undefined
			&& "function" === typeof opt
		) {
			cb = opt
			opt = null
		}

		if (!opt) {
			opt = {}
		}

		const qs = {}
		qs["route_id"] = id
		if (true === opt["includeTracking"]) {
			qs["device_tracking_history"] = "1"
		}

		if (true === opt["includeDirections"]) {
			qs["directions"] = "1"
		}

		if (undefined !== opt["includeRoutePath"]) {
			qs["route_path_output"] = opt.includeRoutePath ? "Points" : "None"
		}

		if (true === opt["compressPathPoints"]) {
			qs["compress_path_points"] = "1"
		}

		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/route.php",
			qs,
			validationContext: "Routes.Route",
		}, cb)
	}

	/**
	 * Get a limited number of the routes belonging to the user.
	 *
	 * @see {@link https://route4me.io/docs/#get-multiple-routes}
	 * @since 0.1.8
	 * @todo TODO: make options optional param
	 *
	 * @param {Object} options               - List-parameters
	 * @param {number} [options.limit]       - List limit
	 * @param {number} [options.offset]      - List offset
	 * @param {string} [options.startDate]   - Start date of route as "YYYY-MM-DD"
	 * @param {string} [options.endDate]     - End date of route as "YYYY-MM-DD"
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Routes>} [callback]
  	 */
	list(options, callback) {
		const qs = {}

		if ("limit" in options) {
			qs["limit"] = options.limit
		}

		if ("offset" in options) {
			qs["offset"] = options.offset
		}

		if ("startDate" in options) {
			qs["start_date"] = options.startDate
		}

		if ("endDate" in options) {
			qs["end_date"] = options.endDate
		}

		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/route.php",
			qs,
			validationContext: "Routes.Routes",
		}, callback)
	}

	/**
	 * List V5 routes using a JSON request and return the full pagination response.
	 * Uses bearer authentication with the configured API key. No pages are followed
	 * automatically. The existing V4 list method is unchanged.
	 *
	 * @param {Object} [data={}] - JSON list request; fields are passed through
	 * @param {string} [data.query] - Search text
	 * @param {string} [data.search_query] - Search expression
	 * @param {Object} [data.filters] - Route filters, such as route_id
	 * @param {string[]} [data.fields] - Requested fields
	 * @param {string[]} [data.exclude_ids] - Route IDs to exclude
	 * @param {string[]} [data.exist_fields] - Fields that must exist
	 * @param {string[][]} [data.order_by] - Field and direction pairs
	 * @param {string} [data.group_by] - Grouping field
	 * @param {string} [data.timezone] - Timezone
	 * @param {number} [data.page] - Page number, starting at 1
	 * @param {number} [data.per_page] - Results per page, documented maximum 500
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives data, links and meta unchanged
	 */
	listV5(data, callback) {
		let body = data
		let cb = callback
		if ("function" === typeof body && undefined === cb) {
			cb = body
			body = {}
		}
		if (null === body || undefined === body) body = {}
		if ("[object Object]" !== Object.prototype.toString.call(body)) {
			return this.r._makeError(new errors.Route4MeValidationError("route list data must be an object", data), cb)
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/routes/list",
			body: Object.assign({}, body),
			bearerAuth: true,
			validationContext: null,
		}, cb)
	}

	/**
	 * List one batch of V5 routes with offset/limit query selectors and an empty
	 * JSON body. The response is returned intact, whether an array or an envelope.
	 * No subsequent batches are fetched automatically.
	 *
	 * @param {Object} [options] - Only limit and offset are accepted
	 * @param {number} [options.limit=10] - Positive safe integer
	 * @param {number} [options.offset=0] - Nonnegative safe integer
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listByOffsetV5(options, callback) {
		let opt = options
		let cb = callback
		if ("function" === typeof opt && undefined === cb) {
			cb = opt
			opt = {}
		}
		if (null === opt || undefined === opt) opt = {}
		if ("[object Object]" !== Object.prototype.toString.call(opt)
			|| Object.keys(opt).some(key => key !== "limit" && key !== "offset")) {
			return this.r._makeError(new errors.Route4MeValidationError("route offset list options must contain only limit and offset", options), cb)
		}
		const qs = {
			limit: Object.prototype.hasOwnProperty.call(opt, "limit") ? opt.limit : 10,
			offset: Object.prototype.hasOwnProperty.call(opt, "offset") ? opt.offset : 0,
		}
		if (!Number.isSafeInteger(qs.limit) || qs.limit < 1
			|| !Number.isSafeInteger(qs.offset) || qs.offset < 0) {
			return this.r._makeError(new errors.Route4MeValidationError("limit must be a positive safe integer and offset a nonnegative safe integer", options), cb)
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/routes",
			qs,
			body: {},
			bearerAuth: true,
			validationContext: null,
		}, cb)
	}

	/**
	 * Search the Routes for a Specified Text.
	 *
	 * Search for the specified text throughout all routes belonging to the user’s account.
	 *
	 * @see {@link https://route4me.io/docs/#search-routes}
	 * @since 0.1.10
	 *
	 * @param {string} query          - A text to be searched for
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Routes>} [callback]
	 */
	search(query, callback) {
		const qs = {
			"query": query.toString()
		}

		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/route.php",
			qs,
			validationContext: "Routes.Routes",
		}, callback)
	}

	/**
	 * Update a route’s specified parameters.
	 *
	 * @see {@link https://route4me.io/docs/#update-a-route}
	 * @since 0.1.10
	 *
	 * @param {string}                  id    - Route ID
	 * @param {jsonschema:Routes.Route} data  - New route data
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	 */
	update(id, data, callback) {
		const qs = {
			"route_id": id
		}

		const body = data

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs,
			body,
			validationContext: "Routes.Route",
		}, callback)
	}

	/**
	 * Given multiple route ID’s, remove all routes at the same time.
	 *
	 * @see {@link https://route4me.io/docs/#remove-routes}
	 * @since 0.1.8
	 *
	 * @todo TODO: There is no schema for the response
	 * @example
	 * SampleResponse = {
	 * {
	 * 	"deleted": true,
	 * 	"route_id": "270CB108F227AD6E11827FC08EE4E2D7,C340E3F6AF28E20EFAE0FBE51759C338",
	 * 	"route_ids": [
	 * 		"270CB108F227AD6E11827FC08EE4E2D7",
	 * 		"C340E3F6AF28E20EFAE0FBE51759C338"
	 * 	]
	 * }
	 *
	 * @todo TODO: parse the response
	 *
	 * @param {(number|string|Array<number>|Array<string>)}  ids - Route ID **or** comma-separated
	 * list of route IDs **or** array of route IDs
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.RemoveResponse>} [callback]
	 */
	remove(ids, callback) {
		const idsPure = utils.toStringArray(ids)

		return this.r._makeRequest({
			method: "DELETE",
			path: "/api.v4/route.php",
			qs: {
				"route_id": idsPure,
			},
			validationContext: "Routes.RemoveResponse",
		}, callback)
	}

	/**
	 * Add Addresses to Routes
	 *
	 * @see {@link https://route4me.io/docs/#add-addresses-to-routes}
	 * @tag Routes
	 * @tag Addresses
	 * @since 0.1.10
	 *
	 * @param {string}  id  - Route ID
	 * @param {Array<jsonschema:Addresses.Address>} addresses   - Array of `Addresses`
	 * @param {Object}  [options]                      - Insert options
	 * @param {boolean} [options.optimalPosition=true] - If true, an address will be
	 * inserted at optimal position of a route
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	 */
	linkAddress(id, addresses, options, callback) {
		let opt = options
		let cb = callback
		if (undefined === cb
			&& "function" === typeof (opt)
		) {
			cb = opt
			opt = {}
		}

		if (!opt) {
			opt = {}
		}

		const optimalPosition = undefined === opt.optimalPosition ? true : !!opt.optimalPosition

		const body = {}
		body["optimal_position"] = optimalPosition
		body["addresses"] = addresses

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs: {
				"route_id": id,
			},
			body,
			validationContext: "Routes.Route",
		}, cb)
	}

	/**
	 * REMOVE an address from a route.
	 *
	 * @see {@link https://route4me.io/docs/#remove-addresses-from-routes}
	 * @tag Routes
	 * @tag Addresses
	 * @since 0.1.10
	 *
	 * @param {string}  id         - Route ID
	 * @param {number}  addressId  - Address ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	unlinkAddress(id, addressId, callback) {
		return this.r._makeRequest({
			method: "DELETE",
			path: "/api.v4/address.php",
			qs: {
				"route_id": id,
				"route_destination_id": addressId,
			},
			validationContext: CustomInternalPostProcessing.unlinkAddress,
		}, callback)
	}

	/**
	 * Duplicates the route. More information - on Route4Me API-doc site (see links section).
	 *
	 * @see {@link https://route4me.io/docs/#duplicate-a-route}
	 * @since 0.1.8
	 *
	 * @param {string}  id       - Route ID
	 * @param {module:route4me-node~RequestCallback<string>} [callback] - callback, will be called
	 * with the ID (<string>) of the new created Route
	 */
	duplicate(id, callback) {
		return this.r._makeRequest({
			method: "POST",
			path: "/actions/duplicate_route.php",
			qs: {
				"route_id": id,
				"to": "none",
			},
			validationContext: CustomInternalPostProcessing.duplicate,
		}, callback)
	}

	/**
	 * Merges the list of routes. More information - on Route4Me API-doc site (see links section).
	 *
	 * @see {@link https://route4me.io/docs/#merge-routes}
	 * @since 0.1.8
	 *
	 * @param {string|Array<string>}  ids       - Array of the Route IDs to be merged.
	 * @param {module:route4me-node~RequestCallback<string>} [callback]
	 */
	merge(ids, callback) {
		const idsPure = utils.toStringArray(ids)

		return this.r._makeRequest({
			method: "POST",
			path: "/actions/merge_routes.php",
			body: idsPure,
			validationContext: CustomInternalPostProcessing.merge,
		}, callback)
	}

	/**
	 * Share Routes
	 *
	 * Share a route via email.
	 *
	 * @see {@link https://route4me.io/docs/#share-routes}
	 * @since 0.1.10
	 *
	 * @param {string} id     - Route ID
	 * @param {string} email  - Recipient email
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	share(id, email, callback) {
		const qs = {
			"route_id": id,
			"response_format": "json",
		}

		const form = {
			"recipient_email": email,
		}

		return this.r._makeRequest({
			method: "POST",
			path: "/actions/route/share_route.php",
			qs,
			form,
			validationContext: utils.CustomInternalPostProcessing.fromJsonWithStatus,
		}, callback)
	}

	/**
	 * Move a Destination Into a Route
	 *
	 * _ID of the source route **is not required**_
	 *
	 * @see {@link https://route4me.io/docs/#move-a-destination-into-a-route}
	 * @since 0.1.10
	 *
	 * @param {string} id               - Destination route ID
	 * @param {number} addressId        - An address ID to be moved
	 * @since 1.0.22
	 * @param {number} [afterAddressId] - An address ID in a destination route after
	 * which the moved destination will be inserted
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	pullAddress(id, addressId, afterAddressId, callback) {
		let aaid = afterAddressId || null
		let cb = callback

		if (undefined === cb && "function" === typeof aaid) {
			cb = aaid
			aaid = null
		}

		const form = {
			"to_route_id": id,
			"route_destination_id": addressId
		}

		if (aaid) form.after_destination_id = aaid

		return this.r._makeRequest({
			method: "POST",
			path: "/actions/route/move_route_destination.php",
			form,
			validationContext: CustomInternalPostProcessing.pullAddress,
		}, cb)
	}

	/**
	 * Manually Re-sequence a Route
	 *
	 * @see {@link https://route4me.io/docs/#manually-re-sequence-a-route}
	 * @since 0.1.10
	 *
	 * @param {string}                 id     - Route ID
	 * @param {Object<number, number>} order  - Resequence rules:
	 *
	 * * **keys**: ID of an address
	 * * **values**: new sequence order of the address (counting from `1`)
	 *
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	 */
	resequence(id, order, callback) {
		const qs = {
			"route_id": id,
		}

		const addresses = Object.keys(order)
			.map(addressId => ({
				"route_destination_id": Number(addressId),
				"sequence_no": Number(order[addressId]),
			}))

		const body = {
			addresses
		}

		debug(`route resequence BODY: ${body}`)

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs,
			body,
			validationContext: "Routes.Route",
		}, callback)
	}

	/**
	 * Optimize and re-sequence all destinations
	 *
	 * @see {@link https://route4me.io/docs/#manually-re-sequence-a-route}
	 * @since 0.1.10
	 *
	 * @param {string} id       - Route ID
	 * @param {string} criteria - Optimization type, possible values:
	 * * `Distance` - optimize for distance
	 * * `Time`
	 * * `TimeWithTraffic`
	 * * `NoneOptimize`
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	optimize(id, criteria, callback) {
		const qs = {
			"route_id": id,
		}
		const body = {
			"disable_optimization": "0",
			"optimize": criteria,
		}

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs,
			body,
			validationContext: utils.CustomInternalPostProcessing.fromJsonWithStatus,
		}, callback)
	}

	/**
	 * RouteExamples
	 *
	 * @see {@link https://route4me.io/docs/#optimizations}
	 *
	 * @param {object} param - Optimization params
	 * @param {module:route4me-node~RequestCallback}    [callback]
	 */
	routeexamples_optiomization(param, callback) {
		return this.r._makeRequest({
			method: "POST",
			path: "/api.v4/optimization_problem.php",
			body: param,
			validationContext: "Routes.routeexamples_optiomization",
		}, callback)
	}

	/**
	 * RouteExample
	 * Get Schedule Calendar
	 *
	 * @see {@link https://route4me.io/docs/#get-schedule-calendar}
	 *
	 * @param {object} param - Schedule params
	 * @param {module:route4me-node~RequestCallback}    [callback]
	 */
	get_schedule_calendar(param, callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api/schedule_calendar_data.php",
			qs: Object.assign({}, param),
			validationContext: "Routes.get_schedule_calendar",
		}, callback)
	}

	/**
	 * Store a new Driver Break in the database.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-breaks/5.0}
	 * @since 1.0.12
	 *
	 * @param {object}   options                         - Routebreaks params
	 * @param {string[]} options.route_id                - Route IDs to get result.
	 * @param {object[]} options.breaks                  - Break IDs.
	 * @param {string}   options.breaks.type             - Type of break.
	 * Possible values:
	 *   - approximate_time_of_day
	 *   - certain_number_of_total_elapsed_time
	 *   - certain_number_of_travel_time
	 *   - certain_number_of_service_time
	 *   - certain_number_of_locations
	 * @param {number}   options.breaks.duration         - Duration of break.
	 * @param {number[]} options.breaks.params           - Params break.
	 * @param {boolean}  options.replace_existing_breaks - Replace existing breaks.
	 * @param {module:route4me-node~RequestCallback}       [callback]
	 */
	routeBreaks(options, callback) {
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/route-breaks",
			body: options,
			validationContext: "RouteBreaks.RequestRouteBreak",
		}, callback)
	}

	/**
	 * Get the status by specifying the path parameter ID.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-status/5.0}
	 * @since 1.0.12
	 *
	 * @param {string} routeId                           - Route ID to get status.
	 * @param {module:route4me-node~RequestCallback}       [callback]
	 */
	getStatus(routeId, callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: `/api/v5.0/route-status/${routeId}`,
			validationContext: "RouteStatus.ResponseStatus",
		}, callback)
	}

	/**
	 * Roll back route status by specifying the path parameter ID.
	 * Sometimes a status rollback is possible.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-status/5.0}
	 * @since 1.0.12
	 *
	 * @param {string} routeId                           - Route ID to rollback status.
	 * @param {module:route4me-node~RequestCallback}       [callback]
	 */
	rollbackStatus(routeId, callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: `/api/v5.0/route-status/${routeId}/rollback`,
			validationContext: "RouteStatus.ResponseStatus",
		}, callback)
	}

	/**
	 * Get route status history by specifying the path parameter ID.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-status/5.0}
	 * @since 1.0.12
	 *
	 * @param {string} routeId                           - Route ID to get history status.
	 * @param {object} [options]
	 * @param {string} [options.order_by]                - Result order.
	 * Possible values: 'asc' and 'desc'
	 * @param {number} [options.start]                   - Unix timestamp in seconds.
	 * @param {number} [options.end]                     - Unix timestamp in seconds.
	 * @param {module:route4me-node~RequestCallback}       [callback]
	 */
	getHistoryStatus(routeId, options, callback) {
		let opt = options || {}
		let cb = callback

		if (undefined === cb && "function" === typeof opt) {
			cb = opt
			opt = {}
		}

		return this.r._makeRequest5({
			method: "GET",
			path: `/api/v5.0/route-status/${routeId}/history`,
			qs: opt,
			validationContext: "RouteStatus.HistoryCollection",
		}, cb)
	}

	/**
	 * Store a new Status in the database or update the status by specifying
	 * the path parameter ID.
	 * Route statuses change only forward - planned > started/paused > completed.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-breaks/5.0}
	 * @since 1.0.12
	 *
	 * @param {string} routeId                           - Route ID to update status.
	 * @param {object} params
	 * @param {string} params.status                     - Value of status.
	 * Possible values: 'planned', 'started', 'paused' and 'completed'.
	 * @param {number} params.lat                         - Latitude.
	 * @param {number} params.lng                         - Longitude.
	 * @param {number} params.event_timestamp             - Unix timestamp in seconds..
	 * @param {module:route4me-node~RequestCallback}       [callback]
	 */
	updateStatus(routeId, params, callback) {
		return this.r._makeRequest5({
			method: "POST",
			path: `/api/v5.0/route-status/${routeId}`,
			body: params,
			validationContext: "RouteStatus.ResponseStatus",
		}, callback)
	}

	/**
	 * Store a new Status in the database with 'planned' status.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-breaks/5.0}
	 * @since 1.0.12
	 *
	 * @param {string[]} routeIds                           - Route IDs to set 'planned' status.
	 * @param {module:route4me-node~RequestCallback}          [callback]
	 */
	setPlannedStatus(routeIds, callback) {
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/route-status/planned",
			body: { route_ids: routeIds },
			validationContext: "RouteStatus.StatusCollection",
		}, callback)
	}

	/**
	 * Insert or update route address status/statuses.
	 *
	 * @see {@link https://virtserver.swaggerhub.com/Route4Me/route-breaks/5.0}
	 * @since 1.0.12
	 *
	 * @param {number[]} destinationIds          - Array of destination IDs to set status.
	 * @param {string}   status                  - Value od status to set.
	 * Possible values: 'Skipped', 'Completed', 'Failed' and 'Empty'.
	 * @param {module:route4me-node~RequestCallback}          [callback]
	 */
	routeStopStatus(destinationIds, status, callback) {
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/route-stop-status",
			body: {
				destination_ids: destinationIds,
				status
			},
			validationContext: "RouteStatus.inline_response_200",
		}, callback)
	}

	/**
	 * Get custom data for multiple routes through API V5.
	 *
	 * @param {Array<string>} routeIds - Nonempty array of route IDs
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the custom data collection
	 */
	getBulkCustomData(routeIds, callback) {
		if (!Array.isArray(routeIds) || !routeIds.length
			|| routeIds.some(id => "string" !== typeof id || !id.trim())) {
			return this.r._makeError(new errors.Route4MeValidationError("routeIds must be a nonempty array of route IDs", routeIds), callback)
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/routes/custom-data/bulk",
			body: { route_ids: routeIds.slice() },
			validationContext: null,
		}, callback)
	}

	/**
	 * Get distinct custom data keys used across the organization's routes.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the key names
	 */
	getCustomDataKeys(callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/routes/custom-data/keys",
			validationContext: null,
		}, callback)
	}

	/**
	 * Route reoptimization.
	 *
	 * @since 0.1.21
	 *
	 * @param {string}                  id    - Route ID
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	 */
	reoptimization(id, callback) {
		const qs = {
			"route_id": id,
			"reoptimize": true
		}

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs,
			body: {},
			validationContext: "Routes.Route",
		}, callback)
	}

	/**
	 * Route reoptimization remaining stop.
	 *
	 * @since 0.1.21
	 *
	 * @param {string}                  id    - Route ID
	 * @param {module:route4me-node~RequestCallback<jsonschema:Routes.Route>} [callback]
	 */
	reoptimizationRemainigStop(id, callback) {
		const qs = {
			"route_id": id,
			"reoptimize": true,
			"remaining": true
		}

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/route.php",
			qs,
			body: {},
			validationContext: "Routes.Route",
		}, callback)
	}
}

module.exports = Routes
