"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDestinationInserted = readAccountActivities({ activity_type: "insert-destination" })

if (require.main === module) run(searchDestinationInserted)
module.exports = searchDestinationInserted
