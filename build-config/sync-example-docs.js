"use strict"

const fs = require("fs")
const path = require("path")
const { includeSource, normalize } = require("./example-docs-format")

const root = path.resolve(__dirname, "..")
const examples = [
	["examples/AddressBookV5/get-paginated-addresses.js", "book/en/examples/address-book-pagination.md"],
	["examples/Orders/add-order-custom-fields.js", "book/en/examples/create-order-custom-field.md"],
]

function main(args) {
	if (args.length !== 1 || !["--check", "--write"].includes(args[0])) {
		throw new Error("Usage: node build-config/sync-example-docs.js --check|--write")
	}
	for (const [sourceFile, documentFile] of examples) {
		const source = fs.readFileSync(path.join(root, sourceFile), "utf8")
		const document = fs.readFileSync(path.join(root, documentFile), "utf8")
		const updated = includeSource(document, source)
		if (normalize(document) !== updated) {
			if (args[0] === "--check") {
				throw new Error(`${documentFile} is out of date with ${sourceFile}; refresh with node build-config/sync-example-docs.js --write`)
			}
			fs.writeFileSync(path.join(root, documentFile), updated)
		}
		console.log(`Example documentation synchronized: ${sourceFile} -> ${documentFile}`)
	}
}

if (require.main === module) {
	try { main(process.argv.slice(2)) }
	catch (error) { console.error(error.message); process.exitCode = 1 }
}
