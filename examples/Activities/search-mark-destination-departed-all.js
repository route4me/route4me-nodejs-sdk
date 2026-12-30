"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDestinationDeparted = readAccountActivities({ activity_type: "mark-destination-departed" })

if (require.main === module) run(searchDestinationDeparted)
module.exports = searchDestinationDeparted
