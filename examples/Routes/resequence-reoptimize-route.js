"use strict"

const { run } = require("./route-example")
const optimizeRoute = require("./optimize-route")

if (require.main === module) run(optimizeRoute)
module.exports = optimizeRoute
