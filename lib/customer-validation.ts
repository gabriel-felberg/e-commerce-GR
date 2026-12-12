const validAreaCodes = new Set([
  "11", "12", "13", "14", "15", "16", "17", "18", "19",
  "21", "22", "24", "27", "28",
  "31", "32", "33", "34", "35", "37", "38",
  "41", "42", "43", "44", "45", "46", "47", "48", "49",
  "51", "53", "54", "55",
  "61", "62", "63", "64", "65", "66", "67", "68", "69",
  "71", "73", "74", "75", "77", "79",
  "81", "82", "83", "84", "85", "86", "87", "88", "89",
  "91", "92", "93", "94", "95", "96", "97", "98", "99",
]);

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizeBrazilianPhone(value: string) {
  return digitsOnly(value).slice(0, 11);
}

export function formatBrazilianPhone(value: string) {
  const digits = normalizeBrazilianPhone(value);
  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;

  const areaCode = digits.slice(0, 2);
  const subscriber = digits.slice(2);
  if (subscriber.length <= 4) return `(${areaCode}) ${subscriber}`;

  const firstPartLength = digits.length > 10 ? 5 : 4;
  const firstPart = subscriber.slice(0, firstPartLength);
  const secondPart = subscriber.slice(firstPartLength);
  return `(${areaCode}) ${firstPart}${secondPart ? `-${secondPart}` : ""}`;
}

export function isValidBrazilianPhone(value: string) {
  const digits = normalizeBrazilianPhone(value);
  if (digits.length !== 10 && digits.length !== 11) return false;
  if (!validAreaCodes.has(digits.slice(0, 2))) return false;
  if (digits.length === 11 && digits[2] !== "9") return false;
  return !/^(\d)\1+$/.test(digits);
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}
