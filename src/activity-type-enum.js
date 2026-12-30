"use strict"

/**
 * Known activity feed event types.
 * @readonly
 * @enum {string}
 * @alias ActivityTypeEnum
 * @category Route4Me
 */
const activityTypeEnum = {
	/* eslint-disable key-spacing */
	"Undefined": 			 "",
	AreaAdded:               "area-added",
	AreaRemoved:             "area-removed",
	AreaUpdated:             "area-updated",

	GeofenceEntered:         "geofence-entered",
	GeofenceLeft:            "geofence-left",

	RouteDelete:             "route-delete",
	RouteOptimized:          "route-optimized",
	RouteOwnerChanged:       "route-owner-changed",

	DeleteDestination:       "delete-destination",
	DestinationOutSequence:  "destination-out-sequence",
	InsertDestination:       "insert-destination",
	MarkDestinationDeparted: "mark-destination-departed",
	MarkDestinationVisited:  "mark-destination-visited",
	MoveDestination:         "move-destination",
	UpdateDestinations:      "update-destinations",

	/**
	 * Get driver arrived early activities
	 *
	 * {@link https://route4me.io/docs/#driver-arrived-early}
	 *
	 * @type {string}
	 */
	AddressbookInsert:       "addressbook-insert",
	AddressbookUpdate:       "addressbook-update",
	AddressbookDelete:       "addressbook-delete",

	DriverArrivedEarly:      "driver-arrived-early",
	DriverArrivedLate:       "driver-arrived-late",
	DriverArrivedInTime:     "driver-arrived-in-time",
	DriverArrivedOnTime:     "driver-arrived-on-time",

	LocalGeofenceEntered:    "local_geofence_entered",
	LocalGeofenceLeft:       "local_geofence_left",

	MemberCreated:           "member-created",
	MemberDeleted:           "member-deleted",
	MemberModified:          "member-modified",

	NoteInsert:              "note-insert",

	UserMessage:             "user_message",

	ApprovedToExecute:		 "approved-to-execute",
	RouteDuplicate:			 "route-duplicate",
	RouteMerge:				 "route-merge",
	OrderCreated:			 "order-created",
	OrderUpdated:			 "order-updated",
	OrderDeleted:  			 "order-deleted",
	UnapprovedToExecute:	 "unapproved-to-execute",

	PickupBarcodeScanning:   "pickup_barcode_scanning",

	RouteCompleted:          "route-completed",
	RouteDestinationStatus:  "route-destination-status",
	RoutePaused:             "route-paused",
	RouteStarted:            "route-started",
	RouteUpdate:			 "route-update"
}

module.exports = activityTypeEnum
