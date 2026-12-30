"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchAreaUpdated = readAccountActivities({ activity_type: "area-updated" })

if (require.main === module) run(searchAreaUpdated)
module.exports = searchAreaUpdated
