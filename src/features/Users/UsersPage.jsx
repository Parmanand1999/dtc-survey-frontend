import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { UserPlus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import ConfirmationModal from "@/components/common/ConfirmationModal";
import CustomSearch from "@/components/common/CustomSearch";
import CustomButton from "@/components/common/Buttons/CustomButton";
import useDebounce from "@/hooks/useDebounceHook";
import useAuthStore from "@/store/useAuthStore";
import { ROLE_OPTIONS } from "@/constants/roles";
import { listUsersApi, resendInviteApi, unlockUserApi, updateUserStatusApi } from "@/Services/userService";
import { getMeApi } from "@/Services/authService";
import { getErrorMessage } from "@/utils/apiError";
import {
  USER_ACTION_LABELS,
  USER_STATUS,
  getUserColumns,
} from "@/components/common/TableComponents/TablefieldsColumns";
import UserFormDialog from "./UserFormDialog";

// What each row action asks before doing it, which API it calls and what it says afterwards.
// The button text lives in TablefieldsColumns (USER_ACTION_LABELS).
const ACTIONS = {
  disable: {
    question: (u) => `Disable ${u.name}? They will be signed out on every device.`,
    run: (u) => updateUserStatusApi(u.userId, "disabled"),
    done: () => "Account disabled.",
  },
  enable: {
    question: (u) => `Enable ${u.name} again?`,
    run: (u) => updateUserStatusApi(u.userId, "active"),
    done: () => "Account enabled.",
  },
  unlock: {
    question: (u) => `Unlock ${u.name}?`,
    run: (u) => unlockUserApi(u.userId),
    done: () => "Account unlocked.",
  },
  resend: {
    question: (u) => `Send a new invitation email to ${u.email}? The old link will stop working.`,
    run: (u) => resendInviteApi(u.userId),
    done: (data) => (data.inviteSent ? "Invitation sent." : null),
  },
};

const selectClass = "h-9 rounded-lg border border-input bg-card px-2 text-xs";

const UsersPage = () => {
  const selfId = useAuthStore((state) => state.user?.userId);
  const login = useAuthStore((state) => state.login);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [pagination, setPagination] = useState({ pageIndex: 1, pageSize: 10 });
  const [version, setVersion] = useState(0); // +1 = load the list again
  const [result, setResult] = useState({ key: null, users: [], total: 0 });
  const [editor, setEditor] = useState(null); // null = closed, { user: null } = add, { user } = edit
  const [confirm, setConfirm] = useState(null); // { type, user }
  const [working, setWorking] = useState(false);

  const debouncedSearch = useDebounce(search.trim(), 400);

  // One text that describes the wanted list. While the answer we hold is for another one, we are loading.
  const requestKey = JSON.stringify({
    page: pagination.pageIndex,
    limit: pagination.pageSize,
    role: role || undefined,
    status: status || undefined,
    search: debouncedSearch || undefined,
    version,
  });

  useEffect(() => {
    let ignore = false; // a newer request has started: drop this answer
    const params = JSON.parse(requestKey);
    delete params.version;

    listUsersApi(params)
      .then((res) => {
        if (ignore) return;
        setResult({ key: requestKey, users: res.data.data.users, total: res.data.meta.total });
      })
      .catch((error) => {
        if (ignore) return;
        if (error.response) toast.error(getErrorMessage(error, "Could not load the officers."));
        setResult({ key: requestKey, users: [], total: 0 });
      });

    return () => {
      ignore = true;
    };
  }, [requestKey]);

  const reload = () => setVersion((v) => v + 1);
  const toFirstPage = () => setPagination((p) => ({ ...p, pageIndex: 1 }));

  const onSaved = () => {
    const editedSelf = editor?.user?.userId === selfId;
    setEditor(null);
    reload();
    // My own name changed: refresh the sidebar and header.
    if (editedSelf) getMeApi().then((res) => login(res.data.data)).catch(() => {});
  };

  const runAction = async () => {
    const { type, user } = confirm;
    setWorking(true);
    try {
      const res = await ACTIONS[type].run(user);
      const message = ACTIONS[type].done(res.data.data);
      if (message) toast.success(message);
      else toast.warning("The email could not be sent. Please try again.");
    } catch (error) {
      if (error.response) toast.error(getErrorMessage(error));
    } finally {
      setWorking(false);
      setConfirm(null);
      reload(); // also after an error: the row may have changed in the meantime
    }
  };

  const columns = getUserColumns({
    selfId,
    onEdit: (user) => setEditor({ user }),
    onAction: (type, user) => setConfirm({ type, user }),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <CustomSearch
          className="max-w-xs"
          placeholder="Search name or email"
          searchQuery={search}
          setSearchQuery={(value) => {
            setSearch(value.slice(0, 100));
            toFirstPage();
          }}
        />
        <select
          aria-label="Filter by role"
          className={selectClass}
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            toFirstPage();
          }}
        >
          <option value="">All roles</option>
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className={selectClass}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            toFirstPage();
          }}
        >
          <option value="">All statuses</option>
          {Object.entries(USER_STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <CustomButton className="ml-auto" onClick={() => setEditor({ user: null })}>
          <UserPlus className="h-4 w-4" /> Add officer
        </CustomButton>
      </div>

      <DataTable
        columns={columns}
        data={result.users}
        totalCount={result.total}
        loading={result.key !== requestKey}
        pagination={pagination}
        setPagination={setPagination}
      />

      {editor && (
        <UserFormDialog
          user={editor.user}
          isSelf={editor.user?.userId === selfId}
          onClose={() => setEditor(null)}
          onSaved={onSaved}
        />
      )}

      <ConfirmationModal
        openConfirmModal={Boolean(confirm)}
        handleConfirmation={runAction}
        handleCancel={() => !working && setConfirm(null)}
        loading={working}
        type={confirm?.type === "disable" ? "warning" : "info"}
        buttonText={confirm ? USER_ACTION_LABELS[confirm.type] : ""}
        fullDescTex={confirm ? ACTIONS[confirm.type].question(confirm.user) : ""}
        confButtonCassName={confirm?.type === "disable" ? undefined : "bg-primary"}
      />
    </div>
  );
};

export default UsersPage;
