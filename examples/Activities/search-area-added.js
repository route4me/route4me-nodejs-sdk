"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchAreaAdded = readAccountActivities({ activity_type: "area-added" })

if (require.main === module) run(searchAreaAdded)
module.exports = searchAreaAdded
