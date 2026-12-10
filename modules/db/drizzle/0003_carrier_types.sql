UPDATE "auth"."carriers"
SET "type" = 'LCL'
WHERE "slug" IN ('ecu-worldwide', 'vanguard-logistics', 'odyssey');
