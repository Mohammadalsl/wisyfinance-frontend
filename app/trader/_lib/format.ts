/**
 * Utility functions for formatting numbers and dates in English digits
 * Converts Arabic-Indic and Eastern Arabic digits to English (0-9)
 */

/**
 * Converts Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) and Eastern Arabic (۰۱۲۳۴۵۶۷۸۹) to English (0-9)
 */
export function toEnDigits(input: string | number): string {
  if (typeof input === "number") {
    return input.toString();
  }

  const arabicIndic = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  const easternArabic = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

  let result = input;
  
  // Replace Arabic-Indic digits
  arabicIndic.forEach((digit, index) => {
    result = result.replace(new RegExp(digit, "g"), index.toString());
  });

  // Replace Eastern Arabic digits
  easternArabic.forEach((digit, index) => {
    result = result.replace(new RegExp(digit, "g"), index.toString());
  });

  return result;
}

/**
 * Formats money amount in SAR with English digits
 * Returns format: "25,000.00 ر.س"
 */
export function formatMoneySAR(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(toEnDigits(amount)) : amount;
  if (isNaN(num)) return "0.00 ر.س";
  
  const formatted = num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  
  return `${formatted} ر.س`;
}

/**
 * Formats integer numbers with English digits
 * Returns format: "1,234" or "5" (with separators if >= 1000)
 */
export function formatInt(value: number | string): string {
  const num = typeof value === "string" ? parseInt(toEnDigits(value), 10) : Math.floor(value);
  if (isNaN(num)) return "0";

  if (num >= 1000) {
    return num.toLocaleString("en-US");
  }

  return toEnDigits(String(num));
}

/**
 * Formats date to YYYY-MM-DD or DD/MM/YYYY with English digits
 */
export function formatDateYMD(dateISO: string, format: "YYYY-MM-DD" | "DD/MM/YYYY" = "DD/MM/YYYY"): string {
  try {
    const date = new Date(dateISO);
    if (isNaN(date.getTime())) return dateISO;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    if (format === "YYYY-MM-DD") {
      return `${year}-${month}-${day}`;
    } else {
      return `${day}/${month}/${year}`;
    }
  } catch {
    return toEnDigits(dateISO);
  }
}

/**
 * Generic number formatter for counts and IDs
 * Converts to English digits and optionally adds thousand separators
 */
export function formatNumber(input: string | number, addSeparators: boolean = true): string {
  const num = typeof input === "string" ? parseFloat(toEnDigits(input)) : input;
  if (isNaN(num)) return "0";

  if (addSeparators && num >= 1000) {
    return num.toLocaleString("en-US");
  }

  return toEnDigits(String(num));
}

/**
 * Formats number with English digits using Intl.NumberFormat("en-US")
 * @param value - Number or string to format
 * @param fractionDigits - Number of decimal places (default: 2)
 * @returns Formatted string with English digits
 */
export function formatNumberEn(value: number | string | null | undefined, fractionDigits: number = 2): string {
  if (value === null || value === undefined) return "0";
  
  const num = typeof value === "string" ? parseFloat(toEnDigits(value)) : value;
  if (isNaN(num)) return "0";
  
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(num);
}

/**
 * Formats integer with English digits using Intl.NumberFormat("en-US")
 * @param value - Number or string to format
 * @returns Formatted string with English digits (no decimals)
 */
export function formatIntEn(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return "0";
  
  const num = typeof value === "string" ? parseInt(toEnDigits(value), 10) : Math.floor(value);
  if (isNaN(num)) return "0";
  
  return new Intl.NumberFormat("en-US").format(num);
}

/**
 * Formats amount in SAR with English digits
 * @param value - Number or string to format
 * @returns Formatted string like "12,345.67 SAR"
 */
export function formatSAR(value: number | string | null | undefined): string {
  const formatted = formatNumberEn(value, 2);
  return `${formatted} SAR`;
}

/**
 * Safely ensures a value is a number
 * @param value - Value to convert
 * @returns Number or 0 if invalid
 */
export function ensureNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const num = typeof value === "string" ? parseFloat(toEnDigits(value)) : value;
  return isNaN(num) ? 0 : num;
}