import { useState } from "react";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatIst } from "@/utils/formatDate";

// A time is sent as a code-like string; show it the way the rest of the portal shows times.
const show = (field, value) => (field === "approx_time" && !Number.isNaN(Date.parse(value)) ? formatIst(value) : value);

// The commuter's answers beside the standard values saved for them (RFP 3: originals are preserved).
const OriginalAnswers = ({ answers = [], language }) => {
  const [open, setOpen] = useState(false);
  const spoken = language === "hi" ? "Hindi" : "English";

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className="ml-auto">
        <Languages aria-hidden="true" /> Original answers
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 data-[side=right]:sm:max-w-xl">
          <SheetHeader className="border-b border-input/60 pr-12">
            <SheetTitle>Original answers</SheetTitle>
            <SheetDescription>Answered in {spoken}. The saved value is what the portal counts.</SheetDescription>
          </SheetHeader>
          <div className="overflow-y-auto px-4 pb-4">
            {answers.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No original answers were kept for this record.</p>
            ) : (
              <table className="w-full table-fixed text-sm">
                <thead>
                  <tr className="border-b border-input/60 text-left text-xs text-muted-foreground">
                    <th scope="col" className="w-[30%] py-2 pr-2 font-semibold">Question</th>
                    <th scope="col" className="w-[38%] py-2 pr-2 font-semibold">Commuter&apos;s answer</th>
                    <th scope="col" className="py-2 font-semibold">Saved as</th>
                  </tr>
                </thead>
                <tbody>
                  {answers.map((a) => (
                    <tr key={a.field} className="border-b border-slate-100 align-top break-words">
                      <th scope="row" className="py-2 pr-2 text-left text-xs font-normal text-muted-foreground">{a.question.en}</th>
                      <td className="py-2 pr-2 font-medium whitespace-pre-wrap" lang={language}>
                        {a.answer === null ? <span className="text-xs font-normal text-muted-foreground">Chosen from the list</span> : show(a.field, a.answer)}
                      </td>
                      <td className="py-2 whitespace-pre-wrap">{a.saved === null ? "—" : show(a.field, a.saved)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default OriginalAnswers;
