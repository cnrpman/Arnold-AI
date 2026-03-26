import dayjs, { type Dayjs } from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

dayjs.extend(utc)
dayjs.extend(timezone)

const ZONE = "Asia/Shanghai"

export function getDefaultWindow(now: Dayjs = dayjs().tz(ZONE)) {
  const normalizedNow = now.tz(ZONE)
  const end = normalizedNow.day(4).hour(17).minute(0).second(0).millisecond(0)
  const start = end.subtract(14, "day")

  return {
    start: start.format(),
    end: end.format(),
  }
}

export function formatWindowDuration(startIso: string, endIso: string) {
  const start = dayjs(startIso)
  const end = dayjs(endIso)

  if (!start.isValid() || !end.isValid()) {
    return "--"
  }

  const hours = Math.max(end.diff(start, "hour"), 0)
  const days = Math.floor(hours / 24)

  return `${days}d ${hours % 24}h`
}
