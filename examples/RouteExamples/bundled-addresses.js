"use strict"

const run = require("../run-example")
const routeDate = require("./route-date")

// Creates the sample optimization. Run with no arguments.
async function createBundledAddresses(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")
	const today = new Date()

		const optParam = {			
			"addresses": [
			     {
                    "address"    : "3634 W Market St, Fairlawn, OH 44333",
                    "is_depot"          : true,
                    "lat"         : 41.135762259364,
                    "lng"        : -81.629313826561,
                    "time_window_start"  : null,
                    "time_window_end"    : null,
                    "time_window_start_2" : null,
                    "time_window_end_2"   : null,
                    "time"             : null
                  },
                  { 
                    "address"    : "1218 Ruth Ave, Cuyahoga Falls, OH 44221",
                    "lat"         : 41.135762259364,
                    "lng"        : -81.629313826561,
                    "time_window_start"  : 6 * 3600 + 0 * 60,
                    "time_window_end"    : 6 * 3600 + 30 * 60,
                    "time_window_start_2" : 7 * 3600 + 0 * 60,
                    "time_window_end_2"   : 7 * 3600 + 20 * 60,
                    "time"             : 300
                  },
                  { 
                    "address"    : "512 Florida Pl, Barberton, OH 44203",
                    "lat"         : 41.003671512008,
                    "lng"        : -81.598461046815,
                    "time_window_start"  : 7 * 3600 + 30 * 60,
                    "time_window_end"    : 7 * 3600 + 40 * 60,
                    "time_window_start_2" : 8 * 3600 + 0 * 60,
                    "time_window_end_2"   : 8 * 3600 + 10 * 60,
                    "time"             : 300
                  },
                  { 
                    "address"    : "512 Florida Pl, Barberton, OH 44203",
                    "lat"         : 41.003671512008,
                    "lng"        : -81.598461046815,
                    "time_window_start"  : 8 * 3600 + 30 * 60,
                    "time_window_end"    : 8 * 3600 + 40 * 60,
                    "time_window_start_2" : 8 * 3600 + 50 * 60,
                    "time_window_end_2"   : 9 * 3600 + 0 * 60,
                    "time"             : 100
                  },
                  { 
                    "address"    : "3495 Purdue St, Cuyahoga Falls, OH 44221",
                    "lat"         : 41.162971496582,
                    "lng"        : -81.479049682617,
                    "time_window_start"  : 9 * 3600 + 0 * 60,
                    "time_window_end"    : 9 * 3600 + 15 * 60,
                    "time_window_start_2" : 9 * 3600 + 30 * 60,
                    "time_window_end_2"   : 9 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  { 
                    "address"    : "1659 Hibbard Dr, Stow, OH 44224",
                    "lat"         : 41.194505989552,
                    "lng"        : -81.443351581693,
                    "time_window_start"  : 10 * 3600 + 0 * 60,
                    "time_window_end"    : 10 * 3600 + 15 * 60,
                    "time_window_start_2" : 10 * 3600 + 30 * 60,
                    "time_window_end_2"   : 10 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  {
                   "address"     : "2705 N River Rd, Stow, OH 44224",
                    "lat"         : 41.145240783691,
                    "lng"        : -81.410247802734,
                    "time_window_start"  : 11 * 3600 + 0 * 60,
                    "time_window_end"    : 11 * 3600 + 15 * 60,
                    "time_window_start_2" : 11 * 3600 + 30 * 60,
                    "time_window_end_2"   : 11 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  { 
                    "address"    : "10159 Bissell Dr, Twinsburg, OH 44087",
                    "lat"         : 41.340042114258,
                    "lng"        : -81.421226501465,
                    "time_window_start"  : 12 * 3600 + 0 * 60,
                    "time_window_end"    : 12 * 3600 + 15 * 60,
                    "time_window_start_2" : 12 * 3600 + 30 * 60,
                    "time_window_end_2"   : 12 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  {
                   "address"     : "367 Cathy Dr, Munroe Falls, OH 44262",
                    "lat"         : 41.148578643799,
                    "lng"        : -81.429229736328,
                    "time_window_start"  : 13 * 3600 + 0 * 60,
                    "time_window_end"    : 13 * 3600 + 15 * 60,
                    "time_window_start_2" : 13 * 3600 + 30 * 60,
                    "time_window_end_2"   : 13 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  {
                   "address"     : "367 Cathy Dr, Munroe Falls, OH 44262",
                    "lat"         : 41.148578643799,
                    "lng"        : -81.429229736328,
                    "time_window_start"  : 14 * 3600 + 0 * 60,
                    "time_window_end"    : 14 * 3600 + 15 * 60,
                    "time_window_start_2" : 14 * 3600 + 30 * 60,
                    "time_window_end_2"   : 14 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  {
                   "address"     : "512 Florida Pl, Barberton, OH 44203",
                    "lat"         : 41.003671512008,
                    "lng"        : -81.598461046815,
                    "time_window_start"  : 15 * 3600 + 0 * 60,
                    "time_window_end"    : 15 * 3600 + 15 * 60,
                    "time_window_start_2" : 15 * 3600 + 30 * 60,
                    "time_window_end_2"   : 15 * 3600 + 45 * 60,
                    "time"             : 300
                  },
                  {
                   "address"     : "559 W Aurora Rd, Northfield, OH 44067",
                    "lat"         : 41.315116882324,
                    "lng"        : -81.558746337891,
                    "time_window_start"  : 16 * 3600 + 0 * 60,
                    "time_window_end"    : 16 * 3600 + 15 * 60,
                    "time_window_start_2" : 16 * 3600 + 30 * 60,
                    "time_window_end_2"   : 17 * 3600 + 0 * 60,
                    "time"             : 50
                  }
			],
			"parameters": {
				"algorithm_type": 1,
                "route_name": "SD Multiple TW Address Bundling " + today.toUTCString(),
                "route_date": routeDate(1),
                "route_time": 5 * 3600 + 30 * 60,
                "optimize": "Distance",
                "distance_unit": "mi",
				"device_type": "web",
				"bundling": {"mode": 1, "merge_mode": 1, "service_time_rules": {"first_item_mode": 1, "additional_items_mode": 1}}
			}
		}

	return client.Routes.routeexamples_optiomization(optParam)
}

if (require.main === module) run(createBundledAddresses)
module.exports = createBundledAddresses
