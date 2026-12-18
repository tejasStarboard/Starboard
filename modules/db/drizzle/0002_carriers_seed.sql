INSERT INTO "carriers"."carriers" ("slug", "name", "type", "sort_order") VALUES
	('msc', 'MSC', 'FCL', 1),
	('maersk', 'Maersk', 'FCL', 2),
	('cma-cgm', 'CMA CGM', 'FCL', 3),
	('hapag-lloyd', 'Hapag-Lloyd', 'FCL', 4),
	('one', 'ONE', 'FCL', 5),
	('oocl', 'OOCL', 'FCL', 6),
	('hls', 'HLS — Contract API (CargoLane)', 'FCL', 7),
	('ecu-worldwide', 'ECU Worldwide', 'LCL', 8),
	('vanguard-logistics', 'Vanguard Logistics', 'LCL', 9),
	('odyssey', 'Odyssey', 'LCL', 10)
ON CONFLICT ("slug") DO NOTHING;
