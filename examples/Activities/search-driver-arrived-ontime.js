"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDriverArrivedOnTime = readAccountActivities({ activity_type: "driver-arrived-on-time" })

if (require.main === module) run(searchDriverArrivedOnTime)
module.exports = searchDriverArrivedOnTime
