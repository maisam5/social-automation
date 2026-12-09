/**
 * Converts a local date (`YYYY-MM-DD`) and time (`HH:mm` or `HH:mm:ss`)
 * in a given IANA timezone (e.g., "America/New_York", "UTC") into a UTC Date.
 */
export function localDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timeZone: string
): Date {
  // Validate IANA timezone
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new Error(`Invalid timezone: ${timeZone}`);
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr);

  if (!dateMatch || !timeMatch) {
    throw new Error("Invalid date or time format.");
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = Number(timeMatch[3] ?? "0");

  // Initial guess treating wall-clock parts as UTC
  const wallUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);

  const getOffsetMs = (utcMs: number): number => {
    const parts = formatter.formatToParts(new Date(utcMs));
    const lookup: Record<string, number> = {};
    for (const part of parts) {
      if (part.type !== "literal") {
        lookup[part.type] = Number(part.value);
      }
    }
    const asUtcMs = Date.UTC(
      lookup.year,
      lookup.month - 1,
      lookup.day,
      lookup.hour === 24 ? 0 : lookup.hour,
      lookup.minute,
      lookup.second
    );
    return asUtcMs - utcMs;
  };

  // Two-pass offset resolution handles DST transitions accurately
  const firstOffset = getOffsetMs(wallUtcMs);
  const refinedUtcMs = wallUtcMs - firstOffset;
  const secondOffset = getOffsetMs(refinedUtcMs);
  const finalUtcMs = wallUtcMs - secondOffset;

  const result = new Date(finalUtcMs);
  if (Number.isNaN(result.getTime())) {
    throw new Error("Failed to compute scheduled UTC date.");
  }

  return result;
}
