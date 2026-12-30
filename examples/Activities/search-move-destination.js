"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDestinationMoved = readAccountActivities({ activity_type: "move-destination" })

if (require.main === module) run(searchDestinationMoved)
module.exports = searchDestinationMoved
