import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import DataTable from "@/components/common/TableComponents/DataTable";
import CustomButton from "@/components/common/Buttons/CustomButton";
import { getPrivacyNoticeColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listPrivacyNoticesApi } from "@/Services/settingsService";
import { PrivacyNoticeDialog, ViewNoticeDialog } from "@/features/Settings/RetentionDialogs";
import { usePagedList } from "@/features/Settings/usePagedList";
import { formatIst } from "@/utils/formatDate";

// "Privacy notice" menu page, admin only (RFP 8.5, 8.6): the notice and consent text in use, shown in full,
// and every version with who approved it. The chatbot shows the text to citizens; the portal keeps the record.
const LANGUAGES = [
  { id: "text", label: "English", lang: "en" },
  { id: "textHi", label: "Hindi", lang: "hi" },
];

const InUseCard = ({ notice }) => {
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const text = notice[language.id];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-input bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <p className="font-semibold">
            {notice.version}
            <span className="ml-2 rounded-lg bg-success px-2 py-1 text-xs text-success-foreground">In use</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Approved by {notice.approvedByName} on {formatIst(notice.approvedAt)}
          </p>
        </div>
        <div role="tablist" aria-label="Notice language" className="flex w-fit gap-0.5 rounded-xl bg-muted p-1">
          {LANGUAGES.map((item) => {
            const on = language.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setLanguage(item)}
                className={`flex h-8 cursor-pointer items-center rounded-lg px-3 text-[13px] font-semibold ${on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="max-h-[max(200px,calc(100vh-380px))] overflow-y-auto rounded-lg bg-muted/50 p-4 text-sm leading-relaxed">
        {text ? (
          <p lang={language.lang} className="max-w-3xl whitespace-pre-wrap">
            {text}
          </p>
        ) : (
          <p className="text-muted-foreground">Hindi text not added: citizens who choose Hindi see the English text.</p>
        )}
      </div>
    </div>
  );
};

const PrivacyNoticePage = () => {
  const notices = usePagedList(listPrivacyNoticesApi, "Could not load the privacy notices.");
  // null = closed, "add" = add a version, or { view: notice }
  const [dialog, setDialog] = useState(null);
  const [tab, setTab] = useState("current");

  const current = notices.data?.current ?? null;
  const columns = useMemo(
    () => getPrivacyNoticeColumns({ currentId: current?.noticeId, onView: (notice) => setDialog({ view: notice }) }),
    [current?.noticeId],
  );
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            Privacy notice and consent
            {!notices.loading && (
              <span className="ml-2 text-sm font-medium text-muted-foreground">
                {notices.total} {notices.total === 1 ? "version" : "versions"}
              </span>
            )}
          </h2>
          <p className="text-xs text-muted-foreground">Citizens see this on WhatsApp. Consent is saved with every response.</p>
        </div>
        <CustomButton onClick={() => setDialog("add")} disabled={notices.loading}>
          <Plus className="h-4 w-4" /> Add new version
        </CustomButton>
      </div>

      {notices.total > 1 && (
        <div role="tablist" aria-label="Notice versions" className="flex w-fit max-w-full flex-wrap gap-0.5 rounded-xl bg-muted p-1">
          {[{ id: "current", label: "In use" }, { id: "all", label: "All versions", count: notices.total }].map((item) => {
            const on = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(item.id)}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-lg px-3 text-[13px] font-semibold ${on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
              >
                {item.label}
                {item.count !== undefined && (
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${on ? "bg-primary/10 text-primary" : "bg-card/70"}`}>{item.count}</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {tab === "all" && notices.total > 1 ? (
        <DataTable
          columns={columns}
          data={notices.data?.notices ?? []}
          totalCount={notices.total}
          loading={notices.loading}
          pagination={notices.pagination}
          setPagination={notices.setPagination}
          maxHeight="max(420px, calc(100vh - 330px))"
        />
      ) : current ? (
        <InUseCard notice={current} />
      ) : (
        <p className="rounded-xl border border-input bg-card p-5 text-sm text-muted-foreground">
          {notices.loading ? "Loading…" : "Pending DTC approval: no version has been added yet."}
        </p>
      )}

      {dialog === "add" && (
        <PrivacyNoticeDialog
          current={current}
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
