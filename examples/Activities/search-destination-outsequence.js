"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDestinationOutOfSequence = readAccountActivities({ activity_type: "destination-out-sequence" })

if (require.main === module) run(searchDestinationOutOfSequence)
module.exports = searchDestinationOutOfSequence
