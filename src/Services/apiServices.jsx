import axiosInstance from "@/lib/axiosInstance";

// Thin wrappers over axiosInstance. The "/api/v1" prefix is added by axiosInstance's baseURL,
// so callers pass only the route, e.g. getData("/users").

// GET: data goes as query string (?page=1&limit=10)
export const getData = (endpoint, params = {}) =>
  axiosInstance.get(endpoint, { params });

// POST: data goes as JSON body
export const postData = (endpoint, data, config = {}) =>
  axiosInstance.post(endpoint, data, config);

// PUT: full replace
export const putData = (endpoint, data, config = {}) =>
  axiosInstance.put(endpoint, data, config);

// PATCH: partial update
export const patchData = (endpoint, data, config = {}) =>
  axiosInstance.patch(endpoint, data, config);

// DELETE with query params
export const deleteData = (endpoint, params = {}) =>
  axiosInstance.delete(endpoint, { params });

// DELETE with a JSON body
export const deleteBodyData = (endpoint, data = {}) =>
  axiosInstance.delete(endpoint, { data });
