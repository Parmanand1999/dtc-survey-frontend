import { ChevronDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FILE_FORMATS, exportHints } from "@/utils/downloadFile";

// "Export" button that opens a short list of file formats. onExport(format) does the download.
// Base UI menu: the trigger takes `render` (not Radix `asChild`) and items take onClick (not onSelect).
// hints: a line under each format, e.g. { pdf: "For printing" }; total: the number of records in the list (the PDF hint says when not all of them fit); align: "start" when the button sits on the left.
// note: one line at the top of the menu that says what will be downloaded, e.g. "37,372 records · 25 Nov – 24 Dec 2026".
const ExportMenu = ({
  formats = ["xlsx", "csv", "pdf"],
  onExport,
  loading = false,
  disabled = false,
  label = "Export",
  variant = "outline",
  hints,
  total,
  align = "end",
  note,
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      disabled={loading || disabled}
      render={<Button variant={variant} className="flex cursor-pointer items-center justify-center gap-2" />}
    >
      {loading ? <Spinner className="h-auto w-auto" /> : <Download className="h-4 w-4" />}
      {loading ? "Preparing..." : label}
      <ChevronDown className="h-4 w-4 opacity-70" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align={align} className="min-w-56">
      {note && <p className="border-b border-input/60 px-2 pt-1 pb-1.5 text-xs font-semibold text-muted-foreground">{note}</p>}
      {formats.map((format) => (
        <DropdownMenuItem key={format} onClick={() => onExport(format)} className="flex cursor-pointer flex-col items-start gap-0">
          <span className="text-sm font-semibold">{FILE_FORMATS[format].label}</span>
          <span className="text-xs text-muted-foreground">{hints?.[format] ?? exportHints(total)[format] ?? FILE_FORMATS[format].hint}</span>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export default ExportMenu;
