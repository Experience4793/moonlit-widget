// Prints today's + tomorrow's events from every calendar in macOS Calendar (EventKit) as JSON,
// plus the list of all calendars so the widget can let you pick which ones to show.
import AppKit
import EventKit
import Foundation

func out(_ o: Any) {
    let d = try! JSONSerialization.data(withJSONObject: o)
    FileHandle.standardOutput.write(d)
}

let store = EKEventStore()
let sem = DispatchSemaphore(value: 0)
var granted = false
if #available(macOS 14.0, *) {
    store.requestFullAccessToEvents { g, _ in granted = g; sem.signal() }
} else {
    store.requestAccess(to: .event) { g, _ in granted = g; sem.signal() }
}
_ = sem.wait(timeout: .now() + 30)
if !granted { out(["ok": false, "error": "no calendar access"]); exit(0) }

let skip = Set((ProcessInfo.processInfo.environment["SKIP_CALENDARS"] ?? "")
    .split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces).lowercased() })
let cals = store.calendars(for: .event).filter { !skip.contains($0.title.lowercased()) }
let start = Calendar.current.startOfDay(for: Date())
let end = Calendar.current.date(byAdding: .day, value: 2, to: start)!
let iso = ISO8601DateFormatter()

func hex(_ c: NSColor?) -> String {
    guard let c = c?.usingColorSpace(.sRGB) else { return "" }
    return String(format: "#%02X%02X%02X", Int(c.redComponent * 255), Int(c.greenComponent * 255), Int(c.blueComponent * 255))
}

var events: [[String: Any]] = []
if !cals.isEmpty {
    let evs = store.events(matching: store.predicateForEvents(withStart: start, end: end, calendars: cals))
        .sorted { $0.startDate < $1.startDate }
    for e in evs where e.status != .canceled {
        if let me = e.attendees?.first(where: { $0.isCurrentUser }), me.participantStatus == .declined { continue }
        events.append([
            "title": e.title ?? "(no title)",
            "start": iso.string(from: e.startDate),
            "end": iso.string(from: e.endDate),
            "allDay": e.isAllDay,
            "calendar": e.calendar.title,
            "calendarId": e.calendar.calendarIdentifier,
            "color": hex(e.calendar.color),
            "location": e.location ?? "",
        ])
    }
}
let list: [[String: Any]] = cals
    .sorted { ($0.source.title, $0.title) < ($1.source.title, $1.title) }
    .map { ["id": $0.calendarIdentifier, "title": $0.title, "source": $0.source.title, "color": hex($0.color)] }
out(["ok": true, "calendars": cals.count, "calendarList": list, "events": events])
