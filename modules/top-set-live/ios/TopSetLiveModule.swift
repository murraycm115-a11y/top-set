import ActivityKit
import ExpoModulesCore

struct FrameRecord: Record {
  @Field var at: Double = 0
  @Field var mode: String = "lift"
  @Field var title: String = ""
  @Field var detail: String = ""
  @Field var start: Double?
  @Field var end: Double?
}

private func date(_ ms: Double) -> Date { Date(timeIntervalSince1970: ms / 1000) }

public final class TopSetLiveModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TopSetLive")

    Function("show") { (name: String, since: Double, frames: [FrameRecord]) in
      let list = frames.map { f in
        CardFrame(at: date(f.at), state: TopSetAttributes.ContentState(mode: f.mode, title: f.title, detail: f.detail, start: f.start.map(date), end: f.end.map(date), since: date(since)))
      }
      Task { @MainActor in LiveCard.shared.show(name: name, frames: list) }
    }

    Function("hide") {
      Task { @MainActor in LiveCard.shared.hide() }
    }

    Function("cardAllowed") { () -> Bool in
      ActivityAuthorizationInfo().areActivitiesEnabled
    }

    AsyncFunction("startWorkout") { (intervals: Bool, at: Double) async throws -> Bool in
      guard #available(iOS 26.0, *) else { return false }
      return try await HealthWorkout.shared.start(intervals: intervals, at: date(at))
    }

    AsyncFunction("resumeWorkout") { (intervals: Bool, at: Double) async throws -> Bool in
      guard #available(iOS 26.0, *) else { return false }
      return try await HealthWorkout.shared.resume(intervals: intervals, at: date(at))
    }

    AsyncFunction("finishWorkout") { (at: Double, title: String) async throws -> Bool in
      guard #available(iOS 26.0, *) else { return false }
      return try await HealthWorkout.shared.finish(at: date(at), title: title)
    }

    AsyncFunction("discardWorkout") { () async -> Void in
      guard #available(iOS 26.0, *) else { return }
      await HealthWorkout.shared.discard()
    }
  }
}
