export function validPhone(input: unknown) {
  if (typeof input !== "string" || input.length > 64) return false;
  const number = input.trim().replace(/[\s().-]/g, "");
  if (/^\+?994/.test(number)) return /^\+?994[1-9]\d{8}$/.test(number);
  if (number.startsWith("+")) return /^\+[1-9]\d{7,14}$/.test(number);
  return /^0?[1-9]\d{8}$/.test(number);
}

export function mapPoint(url: unknown) {
  if (typeof url !== "string") return null;
  const parts = url.match(/^https:\/\/(?:www\.)?google\.com\/maps\?q=(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!parts || Math.abs(+parts[1]) > 90 || Math.abs(+parts[2]) > 180) return null;
  return { lat: +parts[1], lon: +parts[2] };
}
export function mapLink(lat: number, lon: number) {
  return "https://www.google.com/maps?q=" + lat.toFixed(6) + "," + lon.toFixed(6);
}

export function whatsappDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (value.trim().startsWith("+")) return digits;
  if (/^0?[1-9]\d{8}$/.test(digits)) return "994" + digits.slice(-9);
  return digits;
}
