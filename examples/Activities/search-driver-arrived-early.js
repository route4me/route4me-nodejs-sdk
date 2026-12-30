"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchDriverArrivedEarly = readAccountActivities({ activity_type: "driver-arrived-early" })

if (require.main === module) run(searchDriverArrivedEarly)
module.exports = searchDriverArrivedEarly
