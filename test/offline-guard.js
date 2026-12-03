"use strict"

// Hosted regression tests use mocked transports. Fail before a real connection
// can reach a provider if a test accidentally bypasses its mock.
const net = require("net")
const tls = require("tls")

let connectionAttempts = 0

function denyConnection() {
	connectionAttempts++
	throw new Error("Network connections are disabled in offline regression tests")
}

net.Socket.prototype.connect = denyConnection
tls.connect = denyConnection

module.exports.getConnectionAttempts = () => connectionAttempts
