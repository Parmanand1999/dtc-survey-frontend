import { getAnswerOptionsApi } from "@/Services/queryService";

// The backend's list of survey answers, fetched once and shared by the labels and the filter boxes.
// If it cannot be loaded the screens keep working with the labels written in the portal.
let request = null;

export const loadAnswerOptions = () => {
  request ??= getAnswerOptionsApi()
    .then((res) => res.data.data.questions)
    .catch(() => {
      request = null; // try again next time
      return [];
    });
  return request;
};

// All the answers of these questions, then any saved value that is not in the list (an older code).
export const allChoices = (questions, fields, saved, label) => {
  const listed = questions.filter((q) => fields.includes(q.field)).flatMap((q) => q.options);
  const values = new Set([...listed.map((o) => String(o.code)), ...saved]);
  return [...values].map((value) => ({ value, label: label(value) }));
};
