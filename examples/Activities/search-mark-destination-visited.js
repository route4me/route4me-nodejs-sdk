"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDestinationVisited = readAccountActivities({ activity_type: "mark-destination-visited" })

if (require.main === module) run(searchDestinationVisited)
module.exports = searchDestinationVisited
