"use strict"

function normalize(text) {
	return text.replace(/\r\n?/g, "\n")
}

// Treat example source as text: never load or execute it to build documentation.
function includeSource(document, source, section) {
	const marker = section ? `example-source:${section}` : "example-source"
	const start = `<!-- ${marker}:start -->`
	const end = `<!-- ${marker}:end -->`
	const text = normalize(document)
	const first = text.indexOf(start)
	const last = text.indexOf(end)
	if (first < 0 || last < first || text.indexOf(start, first + start.length) !== -1
		|| text.indexOf(end, last + end.length) !== -1) {
		throw new Error("Expected one ordered pair of example-source markers")
	}
	if (/^<!-- example-source:[^\n]* -->$/m.test(text.slice(first + start.length, last))) {
		throw new Error("Example source blocks must not overlap")
	}
	const code = normalize(source).replace(/\n+$/, "")
	const runs = code.match(/`+/g) || []
	const fence = "`".repeat(runs.reduce((length, run) => Math.max(length, run.length + 1), 3))
	return text.slice(0, first + start.length)
		+ `\n\n${fence}javascript\n${code}\n${fence}\n\n`
		+ text.slice(last)
}

module.exports = { includeSource, normalize }
