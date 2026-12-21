// Counts in the Indian way. Under 1 lakh the full number is shown (45,210). From 1 lakh it is shortened
// (1.23 lakh, 1.5 crore) so it fits in cards and bars; tooltips use exactCount so the real number is never lost.
const LAKH = 100000;
const CRORE = 10000000;

export const exactCount = (n) => n.toLocaleString("en-IN");

const short = (value) => value.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const formatCount = (n) => {
  if (n < LAKH) return exactCount(n);
  return n < CRORE ? `${short(n / LAKH)} lakh` : `${short(n / CRORE)} crore`;
};

export const isShortened = (n) => n >= LAKH;
