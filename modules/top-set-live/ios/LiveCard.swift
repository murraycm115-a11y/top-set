import ActivityKit
import Foundation

struct CardFrame: Sendable {
  let at: Date
  let state: TopSetAttributes.ContentState
}

/// Shows one Live Activity and walks it through a list of timed changes, such as rest and then "go".
@MainActor
final class LiveCard {
  static let shared = LiveCard()
  private var job: Task<Void, Never>?

  func show(name: String, frames: [CardFrame]) {
    let before = job
    before?.cancel()
    job = Task { @MainActor in
      await before?.value
      for (i, frame) in frames.enumerated() {
        let wait = frame.at.timeIntervalSinceNow
        if wait > 0 { try? await Task.sleep(nanoseconds: UInt64(wait * 1_000_000_000)) }
        if Task.isCancelled { return }
        // Woken late: skip straight to whatever should be showing now.
        if i + 1 < frames.count, frames[i + 1].at <= Date() { continue }
        await self.apply(name: name, state: frame.state)
      }
    }
  }

  func hide() {
    let before = job
    before?.cancel()
    job = Task { @MainActor in
      await before?.value
      for activity in Activity<TopSetAttributes>.activities {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }

  private func apply(name: String, state: TopSetAttributes.ContentState) async {
    let content = ActivityContent(state: state, staleDate: state.end)
    let running = Activity<TopSetAttributes>.activities.filter { $0.activityState == .active || $0.activityState == .stale }
    if let activity = running.first {
      await activity.update(content)
      for extra in running.dropFirst() { await extra.end(nil, dismissalPolicy: .immediate) }
      return
    }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    // Can only start while the app is open. If not, the next change made in the app starts it.
    _ = try? Activity.request(attributes: TopSetAttributes(name: name), content: content, pushType: nil)
  }
}
