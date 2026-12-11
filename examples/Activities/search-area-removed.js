"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchAreaRemoved = readAccountActivities({ activity_type: "area-removed" })

if (require.main === module) run(searchAreaRemoved)
module.exports = searchAreaRemoved
