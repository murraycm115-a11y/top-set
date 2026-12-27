import Foundation
import HealthKit

/// Runs a real Apple workout alongside the one being logged, so it lands in Fitness and Health.
@available(iOS 26.0, *)
final class HealthWorkout: NSObject, HKWorkoutSessionDelegate {
  static let shared = HealthWorkout()
  private let store = HKHealthStore()
  private var session: HKWorkoutSession?
  private var builder: HKLiveWorkoutBuilder?
  private var stopped: CheckedContinuation<Void, Never>?
  private let lock = NSLock()

  private var share: Set<HKSampleType> { [HKObjectType.workoutType(), HKQuantityType(.activeEnergyBurned)] }
  private var read: Set<HKObjectType> { [HKObjectType.workoutType(), HKQuantityType(.activeEnergyBurned), HKQuantityType(.heartRate)] }

  /// Returns false when Health isn't available or the person said no.
  func start(intervals: Bool, at date: Date) async throws -> Bool {
    guard HKHealthStore.isHealthDataAvailable() else { return false }
    if session != nil { return true }
    try await store.requestAuthorization(toShare: share, read: read)
    guard store.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized else { return false }

    let config = HKWorkoutConfiguration()
    config.activityType = intervals ? .highIntensityIntervalTraining : .traditionalStrengthTraining
    config.locationType = .indoor
    let next = try HKWorkoutSession(healthStore: store, configuration: config)
    adopt(next, config: config)
    let begin = min(date, Date())
    next.startActivity(with: begin)
    do {
      try await builder?.beginCollection(at: begin)
    } catch {
      next.end()
      clear()
      throw error
    }
    return true
  }

  /// After the app was closed mid-workout: picks the running workout back up, or starts one from the original time.
  func resume(intervals: Bool, at date: Date) async throws -> Bool {
    if session != nil { return true }
    if let old = await recover() {
      adopt(old, config: old.workoutConfiguration)
      return true
    }
    return try await start(intervals: intervals, at: date)
  }

  /// Saves the workout. Returns false when none was running.
  func finish(at date: Date, title: String) async throws -> Bool {
    if session == nil, let old = await recover() { adopt(old, config: old.workoutConfiguration) }
    guard let session, let builder else { return false }
    defer { clear() }
    let end = min(date, Date())
    await stop(session, at: end)
    try? await builder.addMetadata([HKMetadataKeyWorkoutBrandName: title])
    try await builder.endCollection(at: end)
    _ = try await builder.finishWorkout()
    session.end()
    return true
  }

  func discard() async {
    if session == nil, let old = await recover() { adopt(old, config: old.workoutConfiguration) }
    guard let session else { return }
    builder?.discardWorkout()
    session.end()
    clear()
  }

  private func recover() async -> HKWorkoutSession? {
    await withCheckedContinuation { done in
      store.recoverActiveWorkoutSession { old, _ in done.resume(returning: old) }
    }
  }

  private func adopt(_ next: HKWorkoutSession, config: HKWorkoutConfiguration) {
    session = next
    next.delegate = self
    let live = next.associatedWorkoutBuilder()
    live.dataSource = HKLiveWorkoutDataSource(healthStore: store, workoutConfiguration: config)
    builder = live
  }

  private func clear() {
    session = nil
    builder = nil
  }

  /// Asks the session to stop and waits until it has, but never longer than three seconds.
  private func stop(_ session: HKWorkoutSession, at date: Date) async {
    if session.state == .stopped || session.state == .ended { return }
    await withCheckedContinuation { (done: CheckedContinuation<Void, Never>) in
      lock.lock()
      stopped = done
      lock.unlock()
      session.stopActivity(with: date)
      DispatchQueue.global().asyncAfter(deadline: .now() + 3) { [weak self] in self?.didStop() }
    }
  }

  private func didStop() {
    lock.lock()
    let done = stopped
    stopped = nil
    lock.unlock()
    done?.resume()
  }

  func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState, from fromState: HKWorkoutSessionState, date: Date) {
    if toState == .stopped || toState == .ended { didStop() }
  }

  func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
    didStop()
  }
}
