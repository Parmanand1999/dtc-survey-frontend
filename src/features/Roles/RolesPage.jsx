import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Check, Minus } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listRolesApi } from "@/Services/roleService";
import { getErrorMessage } from "@/utils/apiError";

// Rows are permissions, columns are roles. A tick means the role has that permission.
// Read-only: roles and permissions are set in code, so nothing on this page can change them.
const RolesPage = () => {
  const [state, setState] = useState({ loading: true, data: null });

  useEffect(() => {
    let ignore = false;

    listRolesApi()
      .then((res) => {
        if (!ignore) setState({ loading: false, data: res.data.data });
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

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-base font-semibold">Roles and permissions</h2>
        <p className="text-xs text-muted-foreground">
          Permissions are set by the system and cannot be changed on this screen.
        </p>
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
                  const has = role.permissions.includes(permission.key);
                  return (
                    <TableCell key={role.key} className="text-center">
                      {has ? (
                        <Check className="mx-auto h-4 w-4 text-success-foreground" aria-label="Allowed" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-muted-foreground" aria-label="Not allowed" />
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default RolesPage;
