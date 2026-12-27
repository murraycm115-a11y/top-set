import ActivityKit
import SwiftUI
import WidgetKit

@main
struct TopSetCardBundle: WidgetBundle {
  var body: some Widget { TopSetCard() }
}

private let green = Color(red: 0.184, green: 0.863, blue: 0.416)
private let blue = Color(red: 0.373, green: 0.671, blue: 1)
private let dim = Color(red: 0.612, green: 0.647, blue: 0.627)

private struct Look {
  let state: TopSetAttributes.ContentState
  /// The countdown ran out and the app hasn't said anything since.
  let over: Bool

  var tint: Color {
    switch state.mode {
    case "rest": return over ? green : blue
    case "ready", "paused": return .white
    default: return green
    }
  }
  var title: String { state.mode == "rest" && over ? "Go" : state.title }
  var range: ClosedRange<Date>? {
    guard !over, let start = state.start, let end = state.end, start < end else { return nil }
    return start...end
  }
}

/// Counts by itself, even while the app is asleep: down to the end of a rest, or up from the start of the workout.
private struct Clock: View {
  let look: Look
  var body: some View {
    if let range = look.range {
      Text(timerInterval: range, countsDown: true)
    } else if look.state.mode == "paused" {
      Image(systemName: "pause.fill")
    } else if look.over {
      Text("0:00")
    } else {
      Text(look.state.since, style: .timer)
    }
  }
}

private struct Bar: View {
  let look: Look
  var body: some View {
    if let range = look.range {
      ProgressView(timerInterval: range, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
        .progressViewStyle(.linear)
        .tint(look.tint)
    }
  }
}

struct TopSetCard: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: TopSetAttributes.self) { context in
      let look = Look(state: context.state, over: context.isStale)
      VStack(alignment: .leading, spacing: 10) {
        HStack(alignment: .center, spacing: 12) {
          VStack(alignment: .leading, spacing: 3) {
            Text(look.title)
              .font(.system(size: 22, weight: .bold))
              .foregroundStyle(look.tint)
            Text(look.state.detail)
              .font(.system(size: 16, weight: .medium))
              .foregroundStyle(.white)
              .lineLimit(2)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
          Clock(look: look)
            .font(.system(size: 52, weight: .heavy).width(.condensed))
            .monospacedDigit()
            .foregroundStyle(look.tint)
            .multilineTextAlignment(.trailing)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .frame(maxWidth: 150, alignment: .trailing)
        }
        Bar(look: look)
      }
      .padding(16)
      .activityBackgroundTint(.black)
      .activitySystemActionForegroundColor(.white)
    } dynamicIsland: { context in
      let look = Look(state: context.state, over: context.isStale)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Text(look.title)
            .font(.system(size: 22, weight: .bold))
            .foregroundStyle(look.tint)
            .padding(.leading, 6)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Clock(look: look)
            .font(.system(size: 36, weight: .heavy).width(.condensed))
            .monospacedDigit()
            .foregroundStyle(look.tint)
            .multilineTextAlignment(.trailing)
            .lineLimit(1)
            .frame(maxWidth: 110, alignment: .trailing)
            .padding(.trailing, 6)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 8) {
            Text(look.state.detail)
              .font(.system(size: 16, weight: .medium))
              .foregroundStyle(.white)
              .lineLimit(1)
              .frame(maxWidth: .infinity, alignment: .leading)
            Bar(look: look)
          }
          .padding(.horizontal, 6)
        }
      } compactLeading: {
        Image(systemName: look.state.mode == "rest" && !look.over ? "timer" : "dumbbell.fill")
          .foregroundStyle(look.tint)
      } compactTrailing: {
        Clock(look: look)
          .font(.system(size: 15, weight: .bold))
          .monospacedDigit()
          .foregroundStyle(look.tint)
          .multilineTextAlignment(.trailing)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
          .frame(width: 48, alignment: .trailing)
      } minimal: {
        Clock(look: look)
          .font(.system(size: 12, weight: .bold))
          .monospacedDigit()
          .foregroundStyle(look.tint)
          .multilineTextAlignment(.center)
          .lineLimit(1)
          .minimumScaleFactor(0.6)
          .frame(width: 34)
      }
      .keylineTint(look.tint)
    }
  }
}
