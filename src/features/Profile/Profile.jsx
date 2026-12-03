import { useEffect, useState } from "react";
import { getMeApi } from "@/Services/authService";
import useAuthStore from "@/store/useAuthStore";
import ChangePasswordForm from "./ChangePasswordForm";

const DETAILS = [
  ["name", "Name"],
  ["email", "Email"],
  ["mobile", "Mobile"],
  ["department", "Department"],
  ["designation", "Designation"],
  ["role", "Role"],
];

const Card = ({ title, children }) => (
  <section className="rounded-xl border border-border bg-card p-5">
    <h2 className="mb-4 text-base font-bold">{title}</h2>
    {children}
  </section>
);

// My own account: details (an admin changes them on the Officers page) and password.
const Profile = () => {
  const storedUser = useAuthStore((state) => state.user);
  // The store keeps only basic fields, so mobile, department... are fetched here.
  const [fullUser, setFullUser] = useState(null);

  useEffect(() => {
    getMeApi()
      .then((res) => setFullUser(res.data.data.user))
      .catch(() => {}); // errors are already handled by axiosInstance
  }, []);

  const user = fullUser ?? storedUser;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Card title="My details">
        <dl className="grid gap-4 sm:grid-cols-2">
          {DETAILS.map(([key, label]) => (
            <div key={key}>
              <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
              <dd className={`text-sm ${key === "role" ? "capitalize" : ""}`}>{user?.[key] || "—"}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title="Change password">
        <ChangePasswordForm />
      </Card>
    </div>
  );
};

export default Profile;
