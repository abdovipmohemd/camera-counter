import Combine
import Foundation
import ARKit
import SceneKit
import UIKit
import AVFoundation
import simd

/// Live AR counting engine.
///
/// Every counted item gets an ARAnchor at its real-world position on the
/// shelf. Identity is decided by world-space distance + appearance, never
/// by screen position alone, so panning away and returning — from above,
/// from the side, closer or farther — re-recognizes the item instead of
/// recounting it. Boxes are re-projected from world anchors every frame,
/// so they stay glued to the physical item.
@MainActor
final class ARManager: NSObject, ObservableObject {
    @Published var boxes: [ProjectedBox] = []
    @Published var inFrameCount: Int = 0
    @Published var statusText: String = "وجّه الكاميرا على الرف وامشِ ببطء"
    @Published var modelState: ModelState = .idle
    @Published var trackingOK: Bool = false
    @Published var torchOn: Bool = false
    @Published var zoom: CGFloat = 1.0
    @Published var zoomRange: ClosedRange<CGFloat> = 1.0...1.0

    enum ModelState: Equatable {
        case idle
        case downloading(Double)
        case ready
        case failed(String)
    }

    let detector = Detector()
    weak var store: Store?
    private(set) var sceneView: ARSCNView?
    private var anchors: [UUID: ARAnchor] = [:]
    private var tentative: [Tentative] = []
    private var undoStack: [UndoAction] = []
    private var detectionBusy = false
    private var lastDetectionTime: TimeInterval = 0
    private var lastPublishTime: TimeInterval = 0
    private var lastVoiceTime: TimeInterval = 0
    private var viewportSize: CGSize = .zero
    private var running = false
    private var wantsRunning = false

    private struct Tentative {
        var id = UUID()
        var worldPosition: SIMD3<Float>
        var worldWidth: Float
        var worldHeight: Float
        var appearance: [Float]
        var score: Float
        var sightings: Int
        var lastSeen: TimeInterval
        var rect: CGRect
    }

    private enum UndoAction {
        case added(UUID)
        case removed(CountedItem)
    }

    // MARK: - Lifecycle

    func attach(sceneView: ARSCNView, store: Store) {
        self.sceneView = sceneView
        self.store = store
        sceneView.session.delegate = self
        sceneView.automaticallyUpdatesLighting = false
        sceneView.scene = SCNScene()
        prepareModel()
        refreshZoomRange()
        if wantsRunning { start() }
    }

    func prepareModel() {
        guard modelState != .ready else { return }
        modelState = .downloading(0)
        detector.prepare(progress: { [weak self] fraction in
            Task { @MainActor in self?.modelState = .downloading(fraction) }
        }, completion: { [weak self] result in
            Task { @MainActor in
                switch result {
                case .success: self?.modelState = .ready
                case .failure(let error): self?.modelState = .failed(error.localizedDescription)
                }
            }
        })
    }

    func start(resumeWorldMap: Bool = true) {
        wantsRunning = true
        guard let sceneView, ARWorldTrackingConfiguration.isSupported else {
            statusText = "الجهاز ده مش بيدعم ARKit"
            return
        }
        let config = ARWorldTrackingConfiguration()
        config.planeDetection = [.horizontal, .vertical]
        config.environmentTexturing = .none
        config.isAutoFocusEnabled = true
        if resumeWorldMap, let map = loadWorldMap() {
            config.initialWorldMap = map
        }
        sceneView.session.run(config, options: [.resetTracking, .removeExistingAnchors])
        running = true
        rebuildAnchors()
        if store?.settings.wakeLock == true {
            UIApplication.shared.isIdleTimerDisabled = true
        }
        if store?.settings.autoFlash == true {
            setTorch(true)
        }
    }

    func pause() {
        wantsRunning = false
        sceneView?.session.pause()
        running = false
        setTorch(false)
        UIApplication.shared.isIdleTimerDisabled = false
        saveWorldMap()
    }

    func setViewportSize(_ size: CGSize) {
        viewportSize = size
    }

    // MARK: - Anchors

    private func rebuildAnchors() {
        guard let sceneView else { return }
        for anchor in anchors.values { sceneView.session.remove(anchor: anchor) }
        anchors.removeAll()
        guard let session = store?.activeSession else { return }
        for item in session.items {
            addAnchor(for: item)
        }
    }

    private func addAnchor(for item: CountedItem) {
        guard let sceneView else { return }
        var transform = matrix_identity_float4x4
        transform.columns.3 = SIMD4(item.position, 1)
        let anchor = ARAnchor(name: item.id.uuidString, transform: transform)
        anchors[item.id] = anchor
        sceneView.session.add(anchor: anchor)
    }

    private func removeAnchor(itemID: UUID) {
        if let anchor = anchors[itemID] {
            sceneView?.session.remove(anchor: anchor)
            anchors[itemID] = nil
        }
    }

    // MARK: - World map persistence (resume on the same shelf)

    private func saveWorldMap() {
        guard let sceneView, let store, var session = store.activeSession,
              !session.items.isEmpty else { return }
        sceneView.session.getCurrentWorldMap { [weak self] map, _ in
            guard let self, let map,
                  let data = try? NSKeyedArchiver.archivedData(withRootObject: map,
                                                                requiringSecureCoding: true)
            else { return }
            Task { @MainActor in
                let name = session.id.uuidString + ".worldmap"
                do {
                    try data.write(to: store.mapsDir.appendingPathComponent(name), options: .atomic)
                    session.worldMapFile = name
                    store.activeSession = session
                } catch { /* world map is a bonus, never block counting */ }
            }
        }
    }

    private func loadWorldMap() -> ARWorldMap? {
        guard let store, let session = store.activeSession,
              let file = session.worldMapFile,
              let data = try? Data(contentsOf: store.mapsDir.appendingPathComponent(file)),
              let map = try? NSKeyedUnarchiver.unarchivedObject(ofClass: ARWorldMap.self, from: data)
        else { return nil }
        return map
    }

    // MARK: - Torch & zoom

    private var captureDevice: AVCaptureDevice? {
        AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back)
            ?? AVCaptureDevice.default(for: .video)
    }

    func setTorch(_ on: Bool) {
        guard let device = captureDevice, device.hasTorch else {
            if on { statusText = "الفلاش مش متاح على الجهاز ده" }
            torchOn = false
            return
        }
        do {
            try device.lockForConfiguration()
            if on {
                try device.setTorchModeOn(level: 1.0)
            } else {
                device.torchMode = .off
            }
            device.unlockForConfiguration()
            torchOn = on
        } catch {
            torchOn = false
        }
    }

    private func refreshZoomRange() {
        guard let device = captureDevice else { return }
        let maxZoom = min(device.maxAvailableVideoZoomFactor, 5.0)
        zoomRange = device.minAvailableVideoZoomFactor...max(1.0, maxZoom)
        zoom = device.videoZoomFactor
    }

    func setZoom(_ value: CGFloat) {
        guard let device = captureDevice else { return }
        let clamped = min(max(value, zoomRange.lowerBound), zoomRange.upperBound)
        do {
            try device.lockForConfiguration()
            device.videoZoomFactor = clamped
            device.unlockForConfiguration()
            zoom = clamped
        } catch { /* zoom is best-effort */ }
    }

    // MARK: - Counting actions

    var count: Int { store?.activeSession?.total ?? 0 }
    var canUndo: Bool { !undoStack.isEmpty }

    func undo() {
        guard let action = undoStack.popLast(), let store else { return }
        var session = store.ensureActiveSession()
        switch action {
        case .added(let id):
            if let item = session.items.first(where: { $0.id == id }) {
                store.deleteThumbnail(item)
            }
            session.items.removeAll(where: { $0.id == id })
            removeAnchor(itemID: id)
        case .removed(let item):
            session.items.append(item)
            addAnchor(for: item)
        }
        store.activeSession = session
        haptic(.light)
    }

    func removeItem(id: UUID) {
        guard let store else { return }
        var session = store.ensureActiveSession()
        guard let item = session.items.first(where: { $0.id == id }) else { return }
        session.items.removeAll(where: { $0.id == id })
        store.activeSession = session
        store.deleteThumbnail(item)
        removeAnchor(itemID: id)
        undoStack.append(.removed(item))
        haptic(.medium)
        statusText = "اتشالت القطعة رقم \(item.number)"
    }

    /// Tap on the camera view: remove a counted box, confirm a tentative
    /// one, or manually add a missed item at that spot.
    func handleTap(at point: CGPoint) {
        // Smallest counted box under the tap wins.
        let hits = boxes.filter { $0.rect.insetBy(dx: -8, dy: -8).contains(point) }
            .sorted { $0.rect.width * $0.rect.height < $1.rect.width * $1.rect.height }
        if let hit = hits.first(where: { $0.counted }) {
            removeItem(id: hit.id)
            return
        }
        if let hit = hits.first, let t = tentative.first(where: { $0.id == hit.id }) {
            confirm(tentative: t, manual: true)
            tentative.removeAll(where: { $0.id == t.id })
            return
        }
        // Manual add at tap location.
        guard viewportSize.width > 0, viewportSize.height > 0,
              let frame = sceneView?.session.currentFrame else { return }
        let normalized = CGPoint(x: point.x / viewportSize.width,
                                 y: point.y / viewportSize.height)
        guard let world = worldPosition(forNormalizedPoint: normalized, frame: frame) else {
            statusText = "مش قادر أحدد مكان القطعة، قرّب شوية وجرّب تاني"
            return
        }
        let rect = CGRect(x: normalized.x - 0.035, y: normalized.y - 0.05,
                          width: 0.07, height: 0.10)
        let t = Tentative(worldPosition: world,
                          worldWidth: 0.07, worldHeight: 0.14,
                          appearance: [], score: 1, sightings: 99,
                          lastSeen: frame.timestamp, rect: rect)
        confirm(tentative: t, manual: true, frame: frame)
    }

    private func confirm(tentative t: Tentative, manual: Bool, frame: ARFrame? = nil) {
        guard let store else { return }
        var session = store.ensureActiveSession()
        let itemID = UUID()
        var thumbFile: String? = nil
        let useFrame = frame ?? sceneView?.session.currentFrame
        if let useFrame,
           let image = detector.thumbnail(pixelBuffer: useFrame.capturedImage,
                                          normalizedRect: t.rect) {
            thumbFile = store.saveThumbnail(image, itemID: itemID)
        }
        let item = CountedItem(id: itemID,
                               number: session.nextNumber,
                               worldPosition: [t.worldPosition.x, t.worldPosition.y, t.worldPosition.z],
                               worldWidth: t.worldWidth,
                               worldHeight: t.worldHeight,
                               appearance: t.appearance,
                               thumbnailFile: thumbFile,
                               manual: manual)
        session.nextNumber += 1
        session.items.append(item)
        store.activeSession = session
        addAnchor(for: item)
        undoStack.append(.added(item.id))
        haptic(.light)
    }

    private func haptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle) {
        guard store?.settings.haptics == true else { return }
        UIImpactFeedbackGenerator(style: style).impactOccurred()
    }

    // MARK: - Detection processing

    private func process(detections: [Detection], frame: ARFrame) {
        guard let store else { return }
        let session = store.ensureActiveSession()
        let now = frame.timestamp
        var matchedItemIDs = Set<UUID>()
        var ambiguous = false

        for det in detections {
            let center = CGPoint(x: det.rect.midX, y: det.rect.midY)
            guard let world = worldPosition(forNormalizedPoint: center, frame: frame) else { continue }
            let distance = simd_distance(world, cameraPosition(frame))
            // Physical size from angular size.
            let focal = frame.camera.intrinsics.columns.0.x
            let imageW = Float(frame.camera.imageResolution.width)
            let worldW = Float(det.rect.width) * imageW / max(focal, 1) * distance
            let worldH = Float(det.rect.height) * Float(frame.camera.imageResolution.height)
                / max(frame.camera.intrinsics.columns.1.y, 1) * distance

            // Match against counted items in world space.
            var bestItem: CountedItem?
            var bestDist: Float = .greatestFiniteMagnitude
            for item in session.items {
                let d = simd_distance(world, item.position)
                if d < bestDist { bestDist = d; bestItem = item }
            }
            if let item = bestItem {
                let threshold = max(0.035, 0.65 * item.worldWidth)
                let appearanceOK = item.appearance.isEmpty || det.appearance.isEmpty
                    || Detector.appearanceDistance(item.appearance, det.appearance) < 0.55
                if bestDist < threshold && appearanceOK {
                    matchedItemIDs.insert(item.id)
                    continue   // already counted — never recount
                }
                if bestDist < threshold * 1.8 {
                    ambiguous = true   // could be the counted one; do not invent a new item quickly
                }
            }

            // Match against tentative items.
            if let idx = tentative.firstIndex(where: {
                simd_distance(world, $0.worldPosition) < max(0.04, 0.7 * $0.worldWidth)
            }) {
                tentative[idx].sightings += 1
                tentative[idx].lastSeen = now
                tentative[idx].score = max(tentative[idx].score, det.score)
                tentative[idx].rect = det.rect
                tentative[idx].worldPosition = (tentative[idx].worldPosition + world) / 2
                if tentative[idx].appearance.isEmpty { tentative[idx].appearance = det.appearance }
                let t = tentative[idx]
                if t.sightings >= 2 || t.score > 0.52 {
                    tentative.remove(at: idx)
                    confirm(tentative: t, manual: false, frame: frame)
                }
            } else if det.score >= 0.20 {
                let t = Tentative(worldPosition: world,
                                  worldWidth: max(0.02, worldW),
                                  worldHeight: max(0.03, worldH),
                                  appearance: det.appearance,
                                  score: det.score,
                                  sightings: 1,
                                  lastSeen: now,
                                  rect: det.rect)
                if det.score > 0.58 && !ambiguous {
                    confirm(tentative: t, manual: false, frame: frame)
                } else {
                    tentative.append(t)
                }
            }
        }

        // Expire stale tentative items.
        tentative.removeAll(where: { now - $0.lastSeen > 2.5 })
        inFrameCount = matchedItemIDs.count + tentative.count

        if ambiguous {
            statusText = "في قطعة مش متأكد منها، وقّف ثانية أو دوس عليها لو ما اتعدّتش"
            speakIfNeeded("في قطعة لسه ما اتعدتش، ارجع تاني ببطء وخلّيها باينة كاملة")
        } else if !tentative.isEmpty {
            statusText = "بيأكد \(tentative.count) قطعة… امشِ ببطء"
        } else {
            statusText = "امشِ ببطء على الرف، واللي اتعدّ مش هيتعدّ تاني"
        }
    }

    private func speakIfNeeded(_ text: String) {
        guard store?.settings.voiceGuidance == true else { return }
        let now = Date().timeIntervalSince1970
        guard now - lastVoiceTime > 6 else { return }
        lastVoiceTime = now
        Voice.shared.speak(text)
    }

    // MARK: - Geometry helpers

    private func cameraPosition(_ frame: ARFrame) -> SIMD3<Float> {
        let c = frame.camera.transform.columns.3
        return SIMD3(c.x, c.y, c.z)
    }

    /// World position for a normalized image point: plane raycast first,
    /// then nearby raw feature points, then a fixed-distance fallback.
    private func worldPosition(forNormalizedPoint point: CGPoint, frame: ARFrame) -> SIMD3<Float>? {
        guard let sceneView, viewportSize.width > 0 else { return nil }
        let viewPoint = CGPoint(x: point.x * viewportSize.width,
                                y: point.y * viewportSize.height)
        if let query = sceneView.raycastQuery(from: viewPoint,
                                              allowing: .estimatedPlane,
                                              alignment: .any),
           let hit = sceneView.session.raycast(query).first {
            let c = hit.worldTransform.columns.3
            return SIMD3(c.x, c.y, c.z)
        }
        // Raw feature points projecting near the detection center.
        if let points = frame.rawFeaturePoints?.points, !points.isEmpty {
            var candidates: [SIMD3<Float>] = []
            for p in points {
                let projected = frame.camera.projectPoint(p, orientation: .portrait,
                                                          viewportSize: viewportSize)
                let nx = projected.x / viewportSize.width
                let ny = projected.y / viewportSize.height
                if abs(nx - point.x) < 0.05 && abs(ny - point.y) < 0.05 {
                    candidates.append(p)
                }
            }
            if !candidates.isEmpty {
                let sorted = candidates.sorted {
                    simd_distance($0, cameraPosition(frame)) < simd_distance($1, cameraPosition(frame))
                }
                return sorted[sorted.count / 2]
            }
        }
        // Fallback: 0.9 m along the camera ray through the point.
        let intrinsics = frame.camera.intrinsics
        let res = frame.camera.imageResolution
        let px = Float(point.x) * Float(res.width)
        let py = Float(point.y) * Float(res.height)
        let dirCam = SIMD3<Float>((px - intrinsics.columns.2.x) / intrinsics.columns.0.x,
                                  -(py - intrinsics.columns.2.y) / intrinsics.columns.1.y,
                                  -1)
        let rotation = simd_float3x3(columns: (
            SIMD3(frame.camera.transform.columns.0.x, frame.camera.transform.columns.0.y, frame.camera.transform.columns.0.z),
            SIMD3(frame.camera.transform.columns.1.x, frame.camera.transform.columns.1.y, frame.camera.transform.columns.1.z),
            SIMD3(frame.camera.transform.columns.2.x, frame.camera.transform.columns.2.y, frame.camera.transform.columns.2.z)
        ))
        let dirWorld = simd_normalize(rotation * dirCam)
        return cameraPosition(frame) + dirWorld * 0.9
    }

    /// Projects counted + tentative items to screen boxes for this frame.
    private func publishBoxes(frame: ARFrame) {
        guard viewportSize.width > 0, let store else { return }
        let camera = frame.camera
        var result: [ProjectedBox] = []
        let session = store.activeSession

        func box(world: SIMD3<Float>, width: Float, height: Float) -> CGRect? {
            let center = camera.projectPoint(world, orientation: .portrait,
                                             viewportSize: viewportSize)
            // Reject points behind the camera.
            let toItem = world - cameraPosition(frame)
            let forward = -SIMD3<Float>(camera.transform.columns.2.x,
                                        camera.transform.columns.2.y,
                                        camera.transform.columns.2.z)
            guard simd_dot(toItem, forward) > 0.05 else { return nil }
            let dist = max(0.1, simd_length(toItem))
            let focalPx = CGFloat(camera.intrinsics.columns.0.x)
                * viewportSize.width / CGFloat(camera.imageResolution.width)
            let w = CGFloat(width) / CGFloat(dist) * focalPx
            let h = CGFloat(height) / CGFloat(dist) * focalPx
            let rect = CGRect(x: center.x - w / 2, y: center.y - h / 2, width: w, height: h)
            let screen = CGRect(origin: .zero, size: viewportSize)
                .insetBy(dx: -60, dy: -60)
            guard rect.intersects(screen), w > 4, h > 4 else { return nil }
            return rect
        }

        if let session {
            for item in session.items {
                if let rect = box(world: item.position, width: item.worldWidth, height: item.worldHeight) {
                    result.append(ProjectedBox(id: item.id, number: item.number,
                                               rect: rect, counted: true, score: 1))
                }
            }
        }
        for t in tentative {
            if let rect = box(world: t.worldPosition, width: t.worldWidth, height: t.worldHeight) {
                result.append(ProjectedBox(id: t.id, number: nil,
                                           rect: rect, counted: false, score: t.score))
            }
        }
        boxes = result
    }
}

// MARK: - ARSessionDelegate

extension ARManager: ARSessionDelegate {
    nonisolated func session(_ session: ARSession, didUpdate frame: ARFrame) {
        Task { @MainActor [weak self] in
            guard let self, self.running else { return }
            switch frame.camera.trackingState {
            case .normal:
                self.trackingOK = true
            case .limited(let reason):
                self.trackingOK = false
                switch reason {
                case .excessiveMotion:
                    self.statusText = "حركة سريعة، هدّي شوية عشان التتبّع يثبت"
                case .insufficientFeatures:
                    self.statusText = "الإضاءة أو التفاصيل قليلة، قرّب من الرف"
                case .initializing, .relocalizing:
                    self.statusText = "بيثبّت مكانه في الفراغ… لحظة"
                @unknown default:
                    break
                }
            case .notAvailable:
                self.trackingOK = false
            }

            // Project boxes at display rate (throttled).
            if frame.timestamp - self.lastPublishTime > 1.0 / 30.0 {
                self.lastPublishTime = frame.timestamp
                self.publishBoxes(frame: frame)
            }

            // Detection cycle.
            guard self.modelState == .ready, !self.detectionBusy,
                  frame.timestamp - self.lastDetectionTime > 0.35 else { return }
            self.detectionBusy = true
            self.lastDetectionTime = frame.timestamp
            let pixelBuffer = frame.capturedImage
            self.detector.detect(pixelBuffer: pixelBuffer) { [weak self] detections in
                Task { @MainActor in
                    guard let self else { return }
                    self.detectionBusy = false
                    guard self.running,
                          let current = self.sceneView?.session.currentFrame else { return }
                    // Use the freshest frame for world placement.
                    _ = pixelBuffer
                    self.process(detections: detections, frame: current)
                }
            }
        }
    }

    nonisolated func session(_ session: ARSession, didFailWithError error: Error) {
        Task { @MainActor [weak self] in
            self?.statusText = "الكاميرا وقفت: \(error.localizedDescription)"
            self?.trackingOK = false
        }
    }

    nonisolated func sessionWasInterrupted(_ session: ARSession) {
        Task { @MainActor [weak self] in
            self?.statusText = "الجلسة اتقطعت، ارجع للرف وكمّل"
        }
    }
}
