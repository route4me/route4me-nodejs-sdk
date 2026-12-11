"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchRouteOptimized = readAccountActivities({ activity_type: "route-optimized" })

if (require.main === module) run(searchRouteOptimized)
module.exports = searchRouteOptimized
