"use strict"

const utils = require("./../utils")
const errors = require("../errors")

/**
 * @deprecated since version 1.0.25
 * @see {@link AddressBookV5.html AddressBookV5}
 *
 * AddressBook facility
 *
 * @category AddressBook
 */
class AddressBook {
	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#new_AddressBookV5_new AddressBookV5}
	 *
	 * Constructor
	 *
	 * @see {@link https://route4me.io/docs/#address-book}
	 * @since 0.1.8
	 * @private
	 *
	 * @param  {RequestManager} requestManager - Request Manager
	 * @return {AddressBook}                   - AddressBook facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+addAddress AddressBookV5.addAddress}
	 *
	 * Create a new AddressBook.
	 *
	 * @see {@link https://route4me.io/docs/#create-a-location}
	 * @since 0.1.8
	 *
	 * @param {jsonschema:AddressBook.AddressBook}  data       - Valid AddressBook data.
	 * @param {module:route4me-node~RequestCallback<jsonschema:
	 * AddressBook.AddressBook>} [callback]
	 */
	create(data, callback) {
		return this.r._makeRequest({
			method: "POST",
			path: "/api.v4/address_book.php",
			body: data,
			validationContext: "AddressBook.AddressBook",
		}, callback)
	}

	/**
	 * Create a legacy V4 contact with an explicit owner in the query and body.
	 * The existing create method retains its body-only request contract.
	 *
	 * @param {number} memberId - Nonnegative safe-integer member ID
	 * @param {Object} data - Contact fields; an optional member_id must match
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	createForMember(memberId, data, callback) {
		if (!Number.isSafeInteger(memberId) || memberId < 0) {
			return this.r._makeError(new errors.Route4MeValidationError("memberId must be a nonnegative safe integer"), callback)
		}
		if (!data || typeof data !== "object" || Array.isArray(data)
			|| (Object.getPrototypeOf(data) !== Object.prototype && Object.getPrototypeOf(data) !== null)
			|| typeof data.toJSON === "function") {
			return this.r._makeError(new errors.Route4MeValidationError("data must be a contact object without a custom JSON serializer"), callback)
		}
		if (Object.prototype.hasOwnProperty.call(data, "member_id")
			&& data.member_id !== undefined && data.member_id !== memberId) {
			return this.r._makeError(new errors.Route4MeValidationError("data.member_id must match memberId"), callback)
		}
		let body
		try {
			// Preserve own JSON keys without invoking object prototype setters in copies.
			body = JSON.stringify(Object.assign(Object.create(null), data, { member_id: memberId }))
		} catch (error) {
			return this.r._makeError(new errors.Route4MeValidationError("data must contain JSON-serializable contact fields"), callback)
		}
		return this.r._makeRequest({
			method: "POST",
			path: "/api.v4/address_book.php",
			qs: { member_id: memberId },
			body,
			validationContext: "AddressBook.AddressBook",
		}, callback)
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+getAddresses AddressBookV5.getAddresses}
	 *
	 * GET locations from an address book by a specified list of locations IDs.
	 *
	 * @see {@link https://route4me.io/docs/#get-locations-by-ids}
	 * @since 0.1.8
	 *
	 * @todo TODO: Parse response
	 * @todo TODO: Remove this method in favor of `list` {@link https://github.com/route4me/route4me-nodejs-sdk/issues/41}
	 *
	 * @param {number|string|Array<number>|Array<string>} ids - Address IDs (as number,
	 * string, CSV-separated string, or an array of numbers, or an array of strings).
	 * @param {module:route4me-node~RequestCallback<jsonschema:
	 * AddressBook.AddressBookSearchResult>} [callback]
	 */
	getMany(ids, callback) {
		const _ids = utils.toIntArray(ids)

		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/address_book.php",
			qs: {
				"address_id": _ids.toString(),
			},
			validationContext: "AddressBook.AddressBookSearchResult",
		}, callback)
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+getAddressesPaginated
	 * AddressBookV5.getAddressesPaginated}
	 *
	 * GET all locations from a user’s address book.
	 *
	 * @see {@link https://route4me.io/docs/#get-locations}
	 * @since 0.1.8
	 *
	 * @todo TODO: Parse response
	 *
	 * @param {String|Number|Array<String>|Array<Number>}	ids	- Order IDs
	 *
	 * @param {Object}	[options]			- List-parameters
	 * @param {Number}	[options.offset]	- List offset
	 * @param {Number}	[options.limit]		- List limit
	 * @param {String}	[options.fields]	- String of comma separated fields to return
	 * @param {Boolean}	[options.routed]	- Return routed or unrouted records
	 * @param {module:route4me-node~RequestCallback<jsonschema:
	 * AddressBook.AddressBookSearchResult>} [callback]
	 */
	list(ids, options, callback) {
		let opt = options || {}
		let cb = callback

		if (undefined === cb && "function" === typeof opt) {
			cb = opt
			opt = {}
		}

		let addressIds = utils.toIntArray(ids)
		if (opt.address_id != null) {
			addressIds = utils.toIntArray(opt.address_id).concat(addressIds)
		}
		return this.search(undefined, Object.assign({}, opt, { address_id: addressIds }), cb)
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+getAddresses AddressBookV5.getAddresses}
	 *
	 * Search an address book location by containing specified text in any
	 * field/defined fields.
	 *
	 * @see {@link https://route4me.io/docs/#get-a-location}
	 * @see {@link https://route4me.io/docs/#location-search}
	 * @since 0.1.8
	 *
	 * @todo TODO: Parse response
	 * @todo TODO: Handle the diffrerent format of the output (when fields are set,
	 * see https://github.com/route4me/route4me-nodejs-sdk/issues/38)
	 *
	 * @param {string} query            - Searched text
	 * @param {Object}	[options]			- List-parameters
	 * @param {Number}	[options.offset]	- List offset
	 * @param {Number}	[options.limit]		- List limit
	 * @param {String}	[options.fields]	- String of comma separated fields to return
	 * @param {Boolean}	[options.routed]	- Return routed or unrouted records
	 * @param {module:route4me-node~RequestCallback<jsonschema:
	 * AddressBook.AddressBookSearchResult>} [callback]
	 */
	search(query, options, callback) {
		const qs = {}
		if (null !== query && undefined !== query) {
			qs["query"] = query
		}

		let opt = options || {}
		let cb = callback

		if (undefined === cb && "function" === typeof opt) {
			cb = opt
			opt = {}
		}

		if ("address_id" in opt) {
			qs["address_id"] = (utils.toIntArray(opt.address_id)).toString()
		}

		if ("offset" in opt) {
			qs["offset"] = opt.offset
		}

		if ("limit" in opt) {
			qs["limit"] = opt.limit
		}

		if ("fields" in opt) {
			qs["fields"] = opt.fields
		}

		if ("routed" in opt && "boolean" === typeof opt.routed) {
			qs["display"] = opt.routed ? "routed" : "unrouted"
		}

		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/address_book.php",
			qs,
			validationContext: "AddressBook.AddressBookSearchResult",
		}, cb)
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+updateAddressById AddressBookV5.updateAddressById}
	 *
	 * UPDATE existing address book location parameters.
	 *
	 * @see {@link https://route4me.io/docs/#update-a-location}
	 * @since 0.1.8
	 *
	 * @param {string}	id		- AddressBook item ID
	 * @param {jsonschema:AddressBook.AddressBook}  data  - Valid AddressBook data.
	 * @param {module:route4me-node~RequestCallback<jsonschema:
	 * AddressBook.AddressBook>} [callback]
	 */
	update(id, data, callback) {
		const d = utils.clone(data)
		d["address_id"] = id

		return this.r._makeRequest({
			method: "PUT",
			path: "/api.v4/address_book.php",
			body: d,
			validationContext: "AddressBook.AddressBook",
		}, callback)
	}

	/**
	 * @deprecated since version 1.0.25
	 * @see {@link AddressBookV5.html#AddressBookV5+deleteAddressesByIds
	 * AddressBookV5.deleteAddressesByIds}
	 *
	 * REMOVE locations from an address book.
	 *
	 * @see {@link https://route4me.io/docs/#remove-locations}
	 * @since 0.1.8
	 *
	 * @todo TODO: There is no schema for the response
	 * @example
	 * SampleResponse = {"status":true}
	 *
	 * @todo TODO: parse the response
	 *
	 * @param {number|string|Array<number>|Array<string>}  ids - locations IDs,
	 * CSV-string OR one ID as string OR one ID as number OR array of strings/numbers
	 * @param {module:route4me-node~RequestCallback<boolean>} [callback]
	 */
	remove(ids, callback) {
		const pureIds = utils.toStringArray(ids)

		return this.r._makeRequest({
			method: "DELETE",
			path: "/api.v4/address_book.php",
			body: {
				"address_ids": pureIds,
			},
			validationContext: "AddressBook.RemoveSchema",
		}, callback)
	}
}

module.exports = AddressBook
