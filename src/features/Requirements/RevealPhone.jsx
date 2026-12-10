import { useState } from "react";
import { toast } from "react-toastify";
import { revealRequirementPhoneApi } from "@/Services/requirementService";
import { getErrorMessage } from "@/utils/apiError";

const linkButton = "cursor-pointer text-xs font-semibold text-primary hover:underline disabled:cursor-wait disabled:opacity-60";

// Shows the masked number. An admin (requirements:view_pii) also gets a "Reveal number" button: one click
// asks the server, which writes an audit entry (who, when, which record) and then sends the full number (RFP 7.14).
// The number is kept in this component only, so leaving the page or pressing Hide removes it.
const RevealPhone = ({ requirementId, maskedPhone, canReveal }) => {
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState(null);

  const reveal = async () => {
    setBusy(true);
    try {
      const res = await revealRequirementPhoneApi(requirementId);
      setPhone(res.data.data.phone);
    } catch (err) {
      // e.g. too many reveals in a short time, or the audit entry could not be saved
      toast.error(err.response ? getErrorMessage(err, "Could not reveal the number.") : "Could not reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <span className="font-medium">{phone ?? maskedPhone}</span>
      {canReveal &&
        (phone ? (
          <button type="button" className={linkButton} onClick={() => setPhone(null)}>
            Hide
          </button>
        ) : (
          <button type="button" className={linkButton} disabled={busy} onClick={reveal}>
            {busy ? "Revealing…" : "Reveal number"}
          </button>
        ))}
    </span>
  );
};

export default RevealPhone;
