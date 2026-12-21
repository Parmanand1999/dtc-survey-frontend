import { useState } from "react";
import { placeColumns, routeColumns } from "@/components/common/TableComponents/TablefieldsColumns";
import { listPlacesApi, listRoutesApi } from "@/Services/masterService";
import { PERMISSIONS } from "@/constants/permissions";
import useAuth from "@/hooks/useAuth";
import MasterImport from "./MasterImport";
import MasterList from "./MasterList";

const STATUS_FILTER = {
  name: "status",
  label: "Status",
  options: [
    { value: "active", label: "Active" },
    { value: "inactive", label: "Inactive" },
  ],
};

const TABS = [
  {
    id: "places",
    label: "Stops and localities",
    list: {
      fetcher: listPlacesApi,
      dataKey: "places",
      columns: placeColumns,
      filters: [
        {
          name: "type",
          label: "Type",
          options: [
            { value: "stop", label: "Bus stop" },
            { value: "locality", label: "Locality" },
          ],
        },
        STATUS_FILTER,
      ],
      searchLabel: "Search",
      searchPlaceholder: "Name, other name or ID",
      errorText: "Could not load the stops and localities.",
    },
  },
  {
    id: "routes",
    label: "Routes",
    list: {
      fetcher: listRoutesApi,
      dataKey: "routes",
      columns: routeColumns,
      filters: [STATUS_FILTER],
      searchLabel: "Search",
      searchPlaceholder: "Route number or ID",
      errorText: "Could not load the routes.",
    },
  },
];

// Only for admins (masterdata:manage)
const IMPORT_TAB = { id: "import", label: "Import", permission: PERMISSIONS.MASTERDATA_MANAGE };

// Lists the portal loaded itself, not supplied by DTC (RFP 5): "v0" is the sample from the seed script, "gtfs-..." a
// public transit feed. The warning goes away when DTC's own master data is loaded.
const isNotFromDtc = (version) => version === "v0" || Boolean(version?.startsWith("gtfs"));

// "Master data" menu page (RFP section 5). Lists for everyone; the import screen is for admins and is
// not connected until DTC's file format is known.
const MasterDataPage = () => {
  const [active, setActive] = useState(TABS[0].id);
  const [version, setVersion] = useState(null);
  const { can } = useAuth();
  const tabs = [...TABS, IMPORT_TAB].filter((tab) => can(tab.permission));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold">Master data</h2>
        <p className="text-xs text-muted-foreground">Bus stops, localities and routes used by the survey.</p>
      </div>

      {isNotFromDtc(version) && (
        <p className="rounded-lg bg-warning px-3 py-2 text-sm font-medium text-warning-foreground">
          This is not DTC's official list of stops and routes. It will be replaced when DTC provides its master data.
        </p>
      )}

      <div role="tablist" aria-label="Master data sections" className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`master-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`master-panel-${tab.id}`}
            onClick={() => setActive(tab.id)}
            className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold ${
              active === tab.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabs stay mounted and are only hidden, so search and page are kept when switching. */}
      {tabs.map(({ id, list }) => (
        <div
          key={id}
          role="tabpanel"
          id={`master-panel-${id}`}
          aria-labelledby={`master-tab-${id}`}
          hidden={active !== id}
        >
          {list ? <MasterList {...list} onVersion={setVersion} /> : <MasterImport />}
        </div>
      ))}
    </div>
  );
};

export default MasterDataPage;
