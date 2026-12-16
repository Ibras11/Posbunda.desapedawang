export function calculateAgeYears(
  birthDateValue: unknown,
  referenceDate = new Date(),
): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(
    String(birthDateValue ?? "").trim(),
  );
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const birthDate = new Date(year, month, day);
  if (
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month ||
    birthDate.getDate() !== day
  ) {
    return null;
  }

  let age = referenceDate.getFullYear() - year;
  if (
    referenceDate.getMonth() < month ||
    (referenceDate.getMonth() === month && referenceDate.getDate() < day)
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}
