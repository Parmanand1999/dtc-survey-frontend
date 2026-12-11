import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listRolesApi, updateRolePermissionsApi } from "@/Services/roleService";
import { getMeApi } from "@/Services/authService";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import useAuthStore from "@/store/useAuthStore";
import { getErrorMessage } from "@/utils/apiError";

// The admin role can never lose this one: without it nobody could open this screen again to undo a mistake.
// The backend refuses it too; the switch is locked here so nobody tries.
const LOCKED = { admin: PERMISSIONS.USERS_MANAGE };

// What each role has now, as { role: [permission keys] }
const toMap = (roles) => Object.fromEntries(roles.map((role) => [role.key, role.permissions]));

const sameList = (a, b) => a.length === b.length && a.every((key) => b.includes(key));

// Rows are permissions, columns are roles. A switch turned on means the role has that permission.
// Switch as many as needed, then press Save: the change is in force at once for everyone with that role.
const RolesPage = () => {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, data: null });
  const [draft, setDraft] = useState({}); // { role: [permission keys] } while editing
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;

    listRolesApi()
      .then((res) => {
        if (ignore) return;
        setState({ loading: false, data: res.data.data });
        setDraft(toMap(res.data.data.roles));
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the roles."));
        setState({ loading: false, data: null });
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (state.loading) {
    return <p className="text-sm text-muted-foreground">Loading roles…</p>;
  }

  if (!state.data) {
    return <p className="text-sm text-destructive">The roles could not be loaded. Please refresh the page.</p>;
  }

  const { permissions, roles } = state.data;
  const saved = toMap(roles);
  const changedRoles = roles.filter((role) => !sameList(draft[role.key] ?? [], saved[role.key]));

  const toggle = (roleKey, permissionKey, on) => {
    setDraft((current) => {
      const list = current[roleKey] ?? [];
      return { ...current, [roleKey]: on ? [...list, permissionKey] : list.filter((key) => key !== permissionKey) };
    });
  };

  const save = async () => {
    setSaving(true);
    let latest = state.data;
    try {
      // One role at a time; the answer of the last call is the table after all changes
      for (const role of changedRoles) {
        const res = await updateRolePermissionsApi(role.key, draft[role.key]);
        latest = res.data.data;
      }
      setState({ loading: false, data: latest });
      setDraft(toMap(latest.roles));
      toast.success("Permissions saved. They are in force now.");

      // Whoever is looking at this screen may have changed their own role: refresh their menu and buttons
      if (changedRoles.some((role) => role.key === user?.role)) {
        const me = await getMeApi();
        useAuthStore.getState().login(me.data.data);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save the permissions."));
      // Some roles may have been saved before the failure: show the real state
      listRolesApi()
        .then((res) => {
          setState({ loading: false, data: res.data.data });
          setDraft(toMap(res.data.data.roles));
        })
        .catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Roles and permissions</h2>
          <p className="text-xs text-muted-foreground">
            Switch a permission on or off for a role, then press Save. It takes effect at once for everyone with that role; a person who
            is signed in sees their menu change when they reload the page.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving || changedRoles.length === 0}
            onClick={() => setDraft(toMap(roles))}
          >
            Cancel
          </Button>
          <Button type="button" disabled={saving || changedRoles.length === 0} onClick={save}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Permission</TableHead>
              {roles.map((role) => (
                <TableHead key={role.key} className="text-center">
                  {role.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions.map((permission) => (
              <TableRow key={permission.key}>
                <TableCell>
                  <span className="font-semibold">{permission.label}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{permission.key}</span>
                </TableCell>
                {roles.map((role) => {
                  const locked = LOCKED[role.key] === permission.key;
                  return (
                    <TableCell key={role.key} className="text-center">
                      <Switch
                        checked={(draft[role.key] ?? []).includes(permission.key)}
                        disabled={saving || locked}
                        title={locked ? "The admin role always keeps this permission" : undefined}
                        aria-label={`${permission.label} for ${role.label}`}
                        onCheckedChange={(on) => toggle(role.key, permission.key, on)}
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {changedRoles.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Not saved yet: {changedRoles.map((role) => role.label).join(", ")}.
        </p>
      )}
    </div>
  );
};

export default RolesPage;
