"use strict"

const run = require("../run-example")
const readAccountActivities = require("./read-account-activities")

const searchMemberModified = readAccountActivities({ activity_type: "member-modified" })

if (require.main === module) run(searchMemberModified)
module.exports = searchMemberModified
