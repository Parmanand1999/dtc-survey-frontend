import { getData, patchData, postData } from "./apiServices";

// Officer accounts. Every call needs the "users:manage" permission (admin).

// { page, limit, role?, status?, search? } -> { users }, meta: { page, limit, total }
export const listUsersApi = (params) => getData("/users", params);

// { name, email, mobile, role, department?, designation? } -> { user, inviteSent }
export const createUserApi = (data) => postData("/users", data);

// Any of { name, mobile, role, department, designation }. Email cannot be changed.
export const updateUserApi = (userId, data) => patchData(`/users/${userId}`, data);

// status: "active" or "disabled"
export const updateUserStatusApi = (userId, status) => patchData(`/users/${userId}/status`, { status });

export const unlockUserApi = (userId) => postData(`/users/${userId}/unlock`);

// -> { user, inviteSent }. Only for users who have not activated yet.
export const resendInviteApi = (userId) => postData(`/users/${userId}/resend-invite`);
