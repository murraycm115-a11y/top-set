import ActivityKit
import Foundation

// The lock screen card is drawn by a separate target, so this type is written twice.
// Keep it identical to modules/top-set-live/ios/TopSetAttributes.swift: iOS matches the two by name and shape.
struct TopSetAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var mode: String // rest, work, ready, paused, lift
    var title: String
    var detail: String
    var start: Date?
    var end: Date?
    var since: Date // when the workout started
  }
  var name: String
}
