"use strict"

const { run } = require("./route-example")
const optimizeRoute = require("./route-reoptimization")

if (require.main === module) run(optimizeRoute)
module.exports = optimizeRoute
