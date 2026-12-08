import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getPrivacyNoticeColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listPrivacyNoticesApi } from "@/Services/settingsService";
import { PrivacyNoticeDialog, ViewNoticeDialog } from "@/features/Settings/RetentionDialogs";
import { usePagedList } from "@/features/Settings/usePagedList";
import { formatIst } from "@/utils/formatDate";

// "Privacy notice" menu page, admin only (RFP 8.5, 8.6): the notice and consent text in use and its
// earlier versions. The chatbot shows the text to citizens; the portal keeps the record.
const PrivacyNoticePage = () => {
  const notices = usePagedList(listPrivacyNoticesApi, "Could not load the privacy notices.");
  // null = closed, "add" = add a version, or { view: notice }
  const [dialog, setDialog] = useState(null);

  const current = notices.data?.current ?? null;
  const columns = useMemo(
    () => getPrivacyNoticeColumns({ currentId: current?.noticeId, onView: (notice) => setDialog({ view: notice }) }),
    [current?.noticeId],
  );
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Privacy notice and consent</h2>
          <p className="text-xs text-muted-foreground">
            {notices.loading
              ? "Loading…"
              : current
                ? `In use: ${current.version}, approved by ${current.approvedByName} on ${formatIst(current.approvedAt)}`
                : "Pending DTC approval: no version has been added yet."}
          </p>
        </div>
        <CustomButton onClick={() => setDialog("add")}>
          <Plus className="h-4 w-4" /> Add new version
        </CustomButton>
      </div>

      <DataTable
        columns={columns}
        data={notices.data?.notices ?? []}
        totalCount={notices.total}
        loading={notices.loading}
        pagination={notices.pagination}
        setPagination={notices.setPagination}
      />

      {dialog === "add" && (
        <PrivacyNoticeDialog
          onClose={close}
          onSaved={() => {
            close();
            notices.reload();
          }}
        />
      )}
      {dialog?.view && <ViewNoticeDialog notice={dialog.view} onClose={close} />}
    </div>
  );
};

export default PrivacyNoticePage;
