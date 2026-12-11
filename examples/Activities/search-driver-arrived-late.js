"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDriverArrivedLate = readAccountActivities({ activity_type: "driver-arrived-late" })

if (require.main === module) run(searchDriverArrivedLate)
module.exports = searchDriverArrivedLate
