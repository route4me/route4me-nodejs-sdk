"use strict"

const errors = require("../errors")

function uploadRequest(manager, timeout = 120000, options, callback, method = "_makeRequest") {
	if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 2147483647) {
		return manager._makeError(new errors.Route4MeValidationError("Invalid upload timeout", timeout), callback)
	}
	return manager[method](Object.assign({}, options, {
		timeouts: { response: timeout, deadline: timeout },
	}), callback)
}

/**
 * Upload files to team storage or upload, preview and geocode CSV/XLS files.
 *
 * @category FileUploading
 */
class FileUploading {
	/**
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Upload a file using the API's `strFilename` multipart field.
	 *
	 * @param {string|Buffer|Blob|ReadableStream} file - File path, buffer, browser file or stream
	 * @param {object} [options] - Upload options
	 * @param {number} [options.timeout] - Upload deadline in milliseconds (default 120000)
	 * @param {string} [options.fileName] - Filename for buffers or an override for a named file
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFile(file, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if (!file) {
			return this.r._makeError(new errors.Route4MeValidationError("file is required", file), cb)
		}

		const name = opt.fileName || ("string" === typeof file ? file : file.name || file.path)
		if ("string" !== typeof name || !/\.(csv|xlsx?)$/i.test(name)) {
			return this.r._makeError(new errors.Route4MeValidationError("Supply fileName ending in .csv, .xls or .xlsx", name), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "POST",
			path: "/actions/upload/upload.php",
			qs: { format: "json" },
			attachments: [{
				name: "strFilename",
				file,
				filename: opt.fileName || undefined,
			}],
			validationContext: null,
		}, cb)
	}

	/**
	 * Upload a binary file to V5 team storage using bearer authentication.
	 * Returns the file metadata object.
	 *
	 * @param {string|Buffer|Blob|ReadableStream} file - File path, buffer, browser file or stream
	 * @param {Object} [options] - Upload options
	 * @param {string} [options.fileName] - Filename override; unnamed files default to attachment
	 * @param {number} [options.timeout] - Upload deadline in milliseconds (default 120000)
	 * @param {string} [options.tags] - Comma-separated tags, sent unchanged; null omits this part
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	uploadTeamFile(file, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options || null == options ? {} : options
		const isPath = "string" === typeof file && !!file.trim()
		const isBuffer = "undefined" !== typeof Buffer && Buffer.isBuffer(file)
		const isBlob = "undefined" !== typeof window && "undefined" !== typeof Blob && file instanceof Blob
		const isStream = file && "function" === typeof file.pipe
		if (!isPath && !isBuffer && !isBlob && !isStream) {
			return this.r._makeError(new errors.Route4MeValidationError(
				"A file path, buffer, Blob or readable stream is required", file), cb)
		}
		if ("object" !== typeof opt || Array.isArray(opt)
			|| (null != opt.tags && "string" !== typeof opt.tags)
			|| (undefined !== opt.fileName && ("string" !== typeof opt.fileName || !opt.fileName.trim()
				|| /[\x00-\x1f\x7f"]/.test(opt.fileName)))) {
			return this.r._makeError(new errors.Route4MeValidationError(
				"Upload options must contain a tags string and a valid filename when provided", options), cb)
		}
		const form = {}
		if (null != opt.tags) form.tags = opt.tags
		const hasFileName = isPath || file.name || file.path
		return uploadRequest(this.r, opt.timeout, {
			method: "POST",
			path: "/api/v5.0/files",
			bearerAuth: true,
			form,
			attachments: [{ name: "upload_file", file,
				filename: opt.fileName || (hasFileName ? undefined : "attachment") }],
			validationContext: null,
		}, cb, "_makeRequest5")
	}

	/**
	 * Preview a previously uploaded CSV/XLS file using GET.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {object} [options] - Request options
	 * @param {number} [options.timeout] - Deadline in milliseconds (default 120000)
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON preview
	 */
	getFilePreview(uploadId, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "GET",
			path: "/actions/upload/csv-xls-preview.php",
			qs: { strUploadID: uploadId, format: "json" },
			omitBody: true,
			validationContext: (data, ctx, res) => data && false === data.status ?
				new errors.Route4MeApiError("File preview failed", res) : data,
		}, cb)
	}

	/**
	 * Start geocoding a previously uploaded CSV/XLS file.
	 * Upload the file with uploadFile first; the API selects it by uploadId.
	 *
	 * @param {string} uploadId - Upload identifier returned by the upload API
	 * @param {object} [options] - Request options
	 * @param {number} [options.timeout] - Deadline in milliseconds (default 120000)
	 * @param {object} [options.arrValidCSVColumns] - Replacement mapping based on the upload default_map
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the JSON response
	 */
	uploadFileGeocode(uploadId, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const opt = "function" === typeof options ? {} : options || {}
		if ("string" !== typeof uploadId || !uploadId.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("uploadId is required", uploadId), cb)
		}
		return uploadRequest(this.r, opt.timeout, {
			method: "POST",
			path: "/actions/upload/csv-xls-geocode.php",
			qs: { strUploadID: uploadId },
			body: opt.arrValidCSVColumns ? { arrValidCSVColumns: opt.arrValidCSVColumns } : {},
			validationContext: null,
		}, cb)
	}
}

module.exports = FileUploading
