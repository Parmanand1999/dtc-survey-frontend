import { getData } from "./apiServices";

// Master data: bus stops, localities and routes. Read only, for admin and officer.

// { page, limit, search?, type?, status? } -> { places }, meta: { page, limit, total }
export const listPlacesApi = (params) => getData("/master/places", params);

// { page, limit, search?, status? } -> { routes }, meta: { page, limit, total }
export const listRoutesApi = (params) => getData("/master/routes", params);
