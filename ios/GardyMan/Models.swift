import Foundation
import simd

/// One counted shelf item. World position is in ARKit world space (meters),
/// so the same physical item keeps its identity when the camera returns.
struct CountedItem: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var number: Int
    var worldPosition: [Float]          // x, y, z in AR world space
    var worldWidth: Float               // estimated physical width (m)
    var worldHeight: Float              // estimated physical height (m)
    var appearance: [Float]             // coarse color histogram, L1 normalized
    var thumbnailFile: String?          // JPEG in Application Support/thumbs
    var countedAt: Date = Date()
    var manual: Bool = false

    var position: SIMD3<Float> {
        SIMD3(worldPosition.count > 0 ? worldPosition[0] : 0,
              worldPosition.count > 1 ? worldPosition[1] : 0,
              worldPosition.count > 2 ? worldPosition[2] : 0)
    }
}

struct InventorySession: Codable, Identifiable, Equatable {
    var id: UUID = UUID()
    var name: String
    var startedAt: Date = Date()
    var finishedAt: Date?
    var items: [CountedItem] = []
    var nextNumber: Int = 1
    var worldMapFile: String?           // archived ARWorldMap for resuming on the same shelf

    var total: Int { items.count }
    var isFinished: Bool { finishedAt != nil }
}

struct AppSettings: Codable, Equatable {
    var voiceGuidance: Bool = true
    var haptics: Bool = true
    var autoFlash: Bool = false
    var wakeLock: Bool = true
}

/// A detection in normalized frame coordinates (0...1, origin top-left).
struct Detection: Equatable {
    var rect: CGRect                    // normalized
    var score: Float
    var appearance: [Float] = []
}

/// A counted/tentative item projected to screen space for drawing.
struct ProjectedBox: Identifiable, Equatable {
    var id: UUID
    var number: Int?
    var rect: CGRect                    // view points
    var counted: Bool
    var score: Float
}
