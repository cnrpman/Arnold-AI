import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { formatWindowDuration, getDefaultWindow } from "./time-window"

dayjs.extend(utc)
dayjs.extend(timezone)

describe("getDefaultWindow", () => {
  it("returns last Thursday 17:00 to this Thursday 17:00 in Asia/Shanghai", () => {
    const now = dayjs.tz("2026-03-26T10:00:00", "Asia/Shanghai")
    const window = getDefaultWindow(now)

    expect(window.start).toBe("2026-03-19T17:00:00+08:00")
    expect(window.end).toBe("2026-03-26T17:00:00+08:00")
  })
})

describe("formatWindowDuration", () => {
  it("formats the span as days and hours", () => {
    expect(
      formatWindowDuration(
        "2026-03-19T17:00:00+08:00",
        "2026-03-26T17:00:00+08:00",
      ),
    ).toBe("7d 0h")
  })

  it("returns a placeholder when either date is invalid", () => {
    expect(formatWindowDuration("", "2026-03-26T17:00:00+08:00")).toBe("--")
  })
})
