-- HiperDino publishes addresses without map coordinates for some stores.
-- Keep the existing requirement for every other chain. Unknown is a NULL pair,
-- never 0,0; the frontend searches by address and omits distance/GeoCoordinates.
alter table public.stores alter column latitude drop not null;
alter table public.stores alter column longitude drop not null;
alter table public.stores add constraint stores_coordinates_pair_check
  check ((latitude is null) = (longitude is null));
alter table public.stores add constraint stores_coordinates_required_check
  check (chain = 'hiperdino' or (latitude is not null and longitude is not null));
