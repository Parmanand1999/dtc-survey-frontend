
import { createBrowserRouter } from "react-router-dom";

import React, { lazy, Suspense } from "react";

import { Navigate, Outlet } from "react-router-dom";
import useAuthStore from "@/store/useAuthStore";
import SkeletonCard from "@/components/common/SkeletonCard";
import ForgotPassword from "@/features/AuthService/ForgotPassword";
import ResetPassword from "@/features/AuthService/ResetPassword";
import VerifyEmail from "@/features/AuthService/VerifyEmail";
import { PERMISSIONS } from "@/constants/permissions";

import { APP_CONFIG } from "@/config/appConfig";
import PermissionGuard from "./PermissionGuard";

// Lazy components
const MainLayout = lazy(() => import("@/layouts/MainLayout"));
const Login = lazy(() => import("@/features/AuthService/Login"));
// const SignUp = lazy(() => import("@/features/AuthService/SignUp"));
const DashBoard = lazy(() => import("@/features/DashBoard/DashBoard"));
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
            // DTC module routes (users, requirements, review...) will be added here step by step,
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
            {
                path: "/verify-email",
                element: (<LazyWrapper><VerifyEmail /></LazyWrapper>),
            },
        ],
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