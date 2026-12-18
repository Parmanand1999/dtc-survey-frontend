
import { createBrowserRouter } from "react-router-dom";

import React, { lazy, Suspense } from "react";

import { Navigate, Outlet } from "react-router-dom";
import useAuthStore from "@/store/useAuthStore";
import SkeletonCard from "@/components/common/SkeletonCard";
import ForgotPassword from "@/features/AuthService/ForgotPassword";
import ResetPassword from "@/features/AuthService/ResetPassword";
import Activate from "@/features/AuthService/Activate";
import { PERMISSIONS } from "@/constants/permissions";

import { APP_CONFIG } from "@/config/appConfig";
import PermissionGuard from "./PermissionGuard";

// Lazy components
const MainLayout = lazy(() => import("@/layouts/MainLayout"));
const Login = lazy(() => import("@/features/AuthService/Login"));
const DashBoard = lazy(() => import("@/features/DashBoard/DashBoard"));
const UsersPage = lazy(() => import("@/features/Users/UsersPage"));
const AdminLayout = lazy(() => import("@/features/Admin/AdminLayout"));
const AuditLogPage = lazy(() => import("@/features/Audit/AuditLogPage"));
const CompleteExportPage = lazy(() => import("@/features/Admin/CompleteExportPage"));
const RolesPage = lazy(() => import("@/features/Roles/RolesPage"));
const SettingsPage = lazy(() => import("@/features/Settings/SettingsPage"));
const IncidentLog = lazy(() => import("@/features/Settings/IncidentLog"));
const SupportTickets = lazy(() => import("@/features/Settings/SupportTickets"));
const ServiceReport = lazy(() => import("@/features/Settings/ServiceReport"));
const PrivacyNoticePage = lazy(() => import("@/features/PrivacyNotice/PrivacyNoticePage"));
const MasterDataPage = lazy(() => import("@/features/MasterData/MasterDataPage"));
const RequirementsPage = lazy(() => import("@/features/Requirements/RequirementsPage"));
const RequirementDetailPage = lazy(() => import("@/features/Requirements/RequirementDetailPage"));
const IssuesPage = lazy(() => import("@/features/Issues/IssuesPage"));
const IssueDetailPage = lazy(() => import("@/features/Issues/IssueDetailPage"));
const ReviewPage = lazy(() => import("@/features/Review/ReviewPage"));
const Profile = lazy(() => import("@/features/Profile/Profile"));
const PageNotFound = lazy(() => import("@/PageNotFound"));
const Unauthorized = lazy(() => import("@/Unauthorized"));

const LazyWrapper = ({ children }) => (
    <Suspense fallback={<SkeletonCard />}>{children}</Suspense>
);

// "Logged in" = we have a user. The real check happens on the server (cookies) on every API call.
const ProtectedLayout = () => {
    const isAuthenticated = useAuthStore((state) => Boolean(state?.user));
    const isAllowed = APP_CONFIG?.bypassAuth || isAuthenticated;

    return isAllowed ? (
        <LazyWrapper>
            <MainLayout />
        </LazyWrapper>
    ) : (
        <Navigate to="/login" replace />
    );
};

const UnauthenticatedLayout = () => {
    const isAuthenticated = useAuthStore((state) => Boolean(state?.user));

    // When bypassAuth is enabled, allow accessing login page or redirecting cleanly
    return (!isAuthenticated || APP_CONFIG?.bypassAuth) ? (
        <Outlet />
    ) : (
        <Navigate to="/" replace />
    );
};

export const APP_ROUTES = [
    {
        path: "/",
        element: <ProtectedLayout />,
        children: [
            {
                element: <PermissionGuard permission={PERMISSIONS.DASHBOARD_VIEW} />,
                children: [
                    {
                        index: true,
                        element: (
                            <LazyWrapper>
                                <DashBoard />
                            </LazyWrapper>
                        ),
                    },
                    { path: "/master-data", element: (<LazyWrapper><MasterDataPage /></LazyWrapper>) },
                ],
            },
            {
                // Admin and officer. Mobile numbers are masked; only an admin can reveal one.
                element: <PermissionGuard permission={PERMISSIONS.REQUIREMENTS_VIEW} />,
                children: [
                    { path: "/requirements", element: (<LazyWrapper><RequirementsPage /></LazyWrapper>) },
                    { path: "/requirements/:requirementId", element: (<LazyWrapper><RequirementDetailPage /></LazyWrapper>) },
                ],
            },
            {
                // Admin and officer (review:manage). Mobile numbers are masked; only an admin can reveal one.
                element: <PermissionGuard permission={PERMISSIONS.REVIEW_MANAGE} />,
                children: [
                    { path: "/issues", element: (<LazyWrapper><IssuesPage /></LazyWrapper>) },
                    { path: "/issues/:issueId", element: (<LazyWrapper><IssueDetailPage /></LazyWrapper>) },
                    { path: "/review", element: (<LazyWrapper><ReviewPage /></LazyWrapper>) },
                ],
            },
            {
                // Every logged-in user can see their own profile: no permission needed.
                path: "/profile",
                element: (
                    <LazyWrapper>
                        <Profile />
                    </LazyWrapper>
                ),
            },
            {
                element: <PermissionGuard permission={PERMISSIONS.USERS_MANAGE} />,
                children: [
                    {
                        path: "/admin",
                        element: (<LazyWrapper><AdminLayout /></LazyWrapper>),
                        children: [
                            { index: true, element: <Navigate to="/admin/officers" replace /> },
                            { path: "officers", element: (<LazyWrapper><UsersPage /></LazyWrapper>) },
                            { path: "roles", element: (<LazyWrapper><RolesPage /></LazyWrapper>) },
                            {
                                element: <PermissionGuard permission={PERMISSIONS.AUDIT_VIEW} />,
                                children: [
                                    { path: "audit-log", element: (<LazyWrapper><AuditLogPage /></LazyWrapper>) },
                                    { path: "complete-export", element: (<LazyWrapper><CompleteExportPage /></LazyWrapper>) },
                                ],
                            },
                        ],
                    },
                ],
            },
            {
                // Admin only: "Settings", and the "Compliance and support" menu group.
                element: <PermissionGuard permission={PERMISSIONS.SETTINGS_MANAGE} />,
                children: [
                    { path: "/settings", element: (<LazyWrapper><SettingsPage /></LazyWrapper>) },
                    { path: "/incidents", element: (<LazyWrapper><IncidentLog /></LazyWrapper>) },
                    { path: "/support", element: (<LazyWrapper><SupportTickets /></LazyWrapper>) },
                    { path: "/service-report", element: (<LazyWrapper><ServiceReport /></LazyWrapper>) },
                    { path: "/privacy-notice", element: (<LazyWrapper><PrivacyNoticePage /></LazyWrapper>) },
                ],
            },
            // DTC module routes (requirements, review...) will be added here step by step,
            // each wrapped in <PermissionGuard permission={...} />.
        ],
    },
    {
        element: <UnauthenticatedLayout />,
        children: [
            {
                path: "/login",
                element: (
                    <LazyWrapper>
                        <Login />
                    </LazyWrapper>
                ),
            },
            {
                path: "/forgot-password",
                element: (<LazyWrapper><ForgotPassword /></LazyWrapper>),
            },
            {
                path: "/reset-password",
                element: (<LazyWrapper><ResetPassword /></LazyWrapper>),
            },
        ],
    },
    {
        // Invitation link from the email. Open to everyone, even if this browser has someone logged in.
        path: "/activate",
        element: (<LazyWrapper><Activate /></LazyWrapper>),
    },
    {
        path: "/unauthorized",
        element: (
            <LazyWrapper>
                <Unauthorized />
            </LazyWrapper>
        ),
    },

    {
        path: "*",
        element: (
            <LazyWrapper>
                <PageNotFound />
            </LazyWrapper>
        ),
    },
];


export const router = createBrowserRouter(APP_ROUTES);