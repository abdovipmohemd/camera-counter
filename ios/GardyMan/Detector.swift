import Foundation
import CoreImage
import UIKit
import OnnxRuntimeBindings

/// On-device shelf-product detection.
/// Model: SKU-110K YOLO11n (single class "object", fixed 640 input,
/// output (1,5,8400) = cx, cy, w, h, score in 640-space).
/// Downloaded once on first launch from Hugging Face and cached on device,
/// so the repo stays text-only and the IPA stays small. Inference runs
/// fully on-device via ONNX Runtime (Core ML execution provider when available).
final class Detector {
    static let modelURL = URL(string: "https://huggingface.co/chistopat/sku110k-yolo11-object-detector/resolve/main/weights/sku110k-yolo11-n640.onnx")!
    static let inputSize = 640

    private var env: ORTEnv?
    private var session: ORTSession?
    private var inputName = "images"
    private var outputName = "output0"
    private let ciContext = CIContext(options: [.useSoftwareRenderer: false])
    private let queue = DispatchQueue(label: "gardy.detector", qos: .userInitiated)

    var isReady: Bool { session != nil }

    static var cachedModelURL: URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("GardyMan", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("sku110k-yolo11-n640.onnx")
    }

    /// Ensures the model file exists (downloading on first launch) and the
    /// ORT session is created. Progress 0...1 during download.
    func prepare(progress: @escaping (Double) -> Void,
                 completion: @escaping (Result<Void, Error>) -> Void) {
        queue.async {
            do {
                let path = Self.cachedModelURL
                if !FileManager.default.fileExists(atPath: path.path) {
                    try self.downloadModel(to: path, progress: progress)
                }
                if self.session == nil {
                    let env = try ORTEnv(loggingLevel: .warning)
                    let options = try ORTSessionOptions()
                    try options.setIntraOpNumThreads(4)
                    // Graph optimization defaults to ORT_ENABLE_ALL.
                    // Neural Engine / GPU when the model supports it; CPU fallback is automatic.
                    try? options.appendCoreMLExecutionProvider(with: ORTCoreMLExecutionProviderOptions())
                    let session = try ORTSession(env: env, modelPath: path.path, sessionOptions: options)
                    self.env = env
                    self.session = session
                    if let name = try? session.inputNames().first { self.inputName = name }
                    if let name = try? session.outputNames().first { self.outputName = name }
                }
                DispatchQueue.main.async { completion(.success(())) }
            } catch {
                DispatchQueue.main.async { completion(.failure(error)) }
            }
        }
    }

    private func downloadModel(to destination: URL, progress: @escaping (Double) -> Void) throws {
        let semaphore = DispatchSemaphore(value: 0)
        var downloadError: Error?
        let task = URLSession.shared.downloadTask(with: Self.modelURL) { tempURL, _, error in
            defer { semaphore.signal() }
            if let error { downloadError = error; return }
            guard let tempURL else {
                downloadError = NSError(domain: "GardyMan", code: 1,
                                        userInfo: [NSLocalizedDescriptionKey: "تنزيل الموديل فشل"])
                return
            }
            do {
                try? FileManager.default.removeItem(at: destination)
                try FileManager.default.moveItem(at: tempURL, to: destination)
            } catch { downloadError = error }
        }
        task.resume()
        // Coarse progress: expected size ~10.6 MB.
        let expected: Int64 = 10_600_000
        while semaphore.wait(timeout: .now() + 0.25) == .timedOut {
            let done = task.countOfBytesReceived
            let fraction = expected > 0 ? min(0.99, Double(done) / Double(expected)) : 0
            DispatchQueue.main.async { progress(fraction) }
        }
        if let downloadError { throw downloadError }
        DispatchQueue.main.async { progress(1) }
    }

    /// Runs detection on a camera frame. Tiles cover 100% of the frame
    /// (full frame + 2x2 overlapping tiles) so there is no blind region;
    /// results are merged with containment-aware NMS.
    /// Completion is called on a background queue.
    func detect(pixelBuffer: CVPixelBuffer,
                completion: @escaping ([Detection]) -> Void) {
        queue.async {
            guard self.session != nil else { completion([]); return }
            let image = CIImage(cvPixelBuffer: pixelBuffer)
            let tiles = Self.tiles()
            var all: [Detection] = []
            for tile in tiles {
                let dets = self.runTile(image: image, tile: tile)
                all.append(contentsOf: dets)
            }
            let merged = Self.merge(all)
            // Attach appearance signatures for identity matching.
            let withAppearance = merged.map { det -> Detection in
                var d = det
                d.appearance = self.appearance(image: image, normalizedRect: det.rect)
                return d
            }
            completion(withAppearance)
        }
    }

    /// Tile rects in normalized top-left coordinates.
    static func tiles() -> [CGRect] {
        var rects: [CGRect] = [CGRect(x: 0, y: 0, width: 1, height: 1)]
        let overlap: CGFloat = 0.18
        let w = 0.5 + overlap / 2
        let h = 0.5 + overlap / 2
        for row in 0..<2 {
            for col in 0..<2 {
                let x = col == 0 ? 0 : 1 - w
                let y = row == 0 ? 0 : 1 - h
                rects.append(CGRect(x: x, y: y, width: w, height: h))
            }
        }
        return rects
    }

    private func runTile(image: CIImage, tile: CGRect) -> [Detection] {
        guard let session else { return [] }
        let extent = image.extent
        // Normalized top-left tile -> CIImage bottom-left crop rect.
        let crop = CGRect(x: extent.origin.x + tile.minX * extent.width,
                          y: extent.origin.y + (1 - tile.maxY) * extent.height,
                          width: tile.width * extent.width,
                          height: tile.height * extent.height)
        let cropped = image.cropped(to: crop)
        guard let tensor = letterboxTensor(cropped) else { return [] }

        do {
            let data = NSMutableData(data: tensor.data)
            let shape: [NSNumber] = [1, 3, NSNumber(value: Self.inputSize), NSNumber(value: Self.inputSize)]
            let input = try ORTValue(tensorData: data, elementType: .float, shape: shape)
            let outputs = try session.run(withInputs: [inputName: input],
                                          outputNames: [outputName],
                                          runOptions: nil)
            guard let output = outputs[outputName] else { return [] }
            let outData = try output.tensorData()
            let info = try output.tensorTypeAndShapeInfo()
            let dims = info.shape.map { $0.intValue }
            return parse(output: outData, dims: dims, tile: tile, letterbox: tensor.meta)
        } catch {
            return []
        }
    }

    struct LetterboxMeta {
        var scale: CGFloat      // crop pixels -> 640 space
        var padX: CGFloat
        var padY: CGFloat
        var cropWidth: CGFloat
        var cropHeight: CGFloat
    }

    /// Letterboxes a crop into 640x640 and returns CHW float tensor (0...1).
    private func letterboxTensor(_ crop: CIImage) -> (data: Data, meta: LetterboxMeta)? {
        let size = CGFloat(Self.inputSize)
        let cw = crop.extent.width, ch = crop.extent.height
        guard cw > 1, ch > 1 else { return nil }
        let scale = min(size / cw, size / ch)
        let scaledW = cw * scale, scaledH = ch * scale
        let padX = (size - scaledW) / 2, padY = (size - scaledH) / 2

        let scaled = crop
            .transformed(by: CGAffineTransform(translationX: -crop.extent.origin.x,
                                               y: -crop.extent.origin.y))
            .transformed(by: CGAffineTransform(scaleX: scale, y: scale))
            .transformed(by: CGAffineTransform(translationX: padX, y: padY))
        let gray = CIImage(color: CIColor(red: 114.0 / 255, green: 114.0 / 255, blue: 114.0 / 255))
            .cropped(to: CGRect(x: 0, y: 0, width: size, height: size))
        let composed = scaled.composited(over: gray)

        var pixelBuffer: CVPixelBuffer?
        let attrs: [CFString: Any] = [kCVPixelBufferCGImageCompatibilityKey: true,
                                      kCVPixelBufferCGBitmapContextCompatibilityKey: true]
        CVPixelBufferCreate(kCFAllocatorDefault, Self.inputSize, Self.inputSize,
                            kCVPixelFormatType_32BGRA, attrs as CFDictionary, &pixelBuffer)
        guard let buffer = pixelBuffer else { return nil }
        ciContext.render(composed, to: buffer)

        CVPixelBufferLockBaseAddress(buffer, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
        guard let base = CVPixelBufferGetBaseAddress(buffer) else { return nil }
        let bytesPerRow = CVPixelBufferGetBytesPerRow(buffer)
        let n = Self.inputSize
        var floats = [Float](repeating: 0, count: 3 * n * n)
        let ptr = base.assumingMemoryBound(to: UInt8.self)
        // CIImage renders bottom-left origin into the buffer rows top-down;
        // row 0 of the buffer is the top of the image as displayed.
        for y in 0..<n {
            let row = ptr + y * bytesPerRow
            for x in 0..<n {
                let p = row + x * 4   // BGRA
                let idx = y * n + x
                floats[idx] = Float(p[2]) / 255.0
                floats[n * n + idx] = Float(p[1]) / 255.0
                floats[2 * n * n + idx] = Float(p[0]) / 255.0
            }
        }
        let data = floats.withUnsafeBufferPointer { Data(buffer: $0) }
        return (data, LetterboxMeta(scale: scale, padX: padX, padY: padY,
                                    cropWidth: cw, cropHeight: ch))
    }

    /// Parses (1,5,8400) or (1,8400,5) single-class YOLO output.
    private func parse(output: NSMutableData, dims: [Int], tile: CGRect,
                       letterbox: LetterboxMeta) -> [Detection] {
        let count = output.length / MemoryLayout<Float>.size
        guard count > 0 else { return [] }
        let floats = output.bytes.bindMemory(to: Float.self, capacity: count)
        var anchors = 8400
        var transposed = false
        if dims.count == 3 {
            if dims[1] == 5 { anchors = dims[2] }
            else if dims[2] == 5 { anchors = dims[1]; transposed = true }
        }
        guard count >= anchors * 5 else { return [] }

        func value(_ channel: Int, _ anchor: Int) -> Float {
            transposed ? floats[anchor * 5 + channel] : floats[channel * anchors + anchor]
        }

        var detections: [Detection] = []
        let size = CGFloat(Self.inputSize)
        for a in 0..<anchors {
            let score = value(4, a)
            guard score >= 0.14 else { continue }
            let cx = CGFloat(value(0, a)), cy = CGFloat(value(1, a))
            let w = CGFloat(value(2, a)), h = CGFloat(value(3, a))
            guard w > 2, h > 2, w < size * 0.92, h < size * 0.92 else { continue }
            // 640 space -> crop pixels -> tile-normalized -> frame-normalized.
            let cropCX = (cx - letterbox.padX) / letterbox.scale
            let cropCY = (cy - letterbox.padY) / letterbox.scale
            let cropW = w / letterbox.scale
            let cropH = h / letterbox.scale
            let nx = tile.minX + (cropCX - cropW / 2) / letterbox.cropWidth * tile.width
            let ny = tile.minY + (cropCY - cropH / 2) / letterbox.cropHeight * tile.height
            let nw = cropW / letterbox.cropWidth * tile.width
            let nh = cropH / letterbox.cropHeight * tile.height
            let rect = CGRect(x: nx, y: ny, width: nw, height: nh)
            // Reject implausible boxes: most of frame, extreme aspect.
            guard rect.width < 0.62, rect.height < 0.78,
                  rect.width > 0.008, rect.height > 0.008 else { continue }
            let aspect = rect.width / max(rect.height, 0.0001)
            guard aspect > 0.08, aspect < 12 else { continue }
            detections.append(Detection(rect: rect, score: score))
        }
        return detections
    }

    /// Containment-aware NMS across tiles: same bottle seen by several
    /// tiles merges to one; dense neighbours stay separate.
    static func merge(_ detections: [Detection]) -> [Detection] {
        let sorted = detections.sorted { $0.score > $1.score }
        var kept: [Detection] = []
        for det in sorted {
            var duplicate = false
            for other in kept {
                let inter = det.rect.intersection(other.rect)
                if inter.isNull || inter.isEmpty { continue }
                let interArea = inter.width * inter.height
                let union = det.rect.width * det.rect.height
                    + other.rect.width * other.rect.height - interArea
                let iou = union > 0 ? interArea / union : 0
                let containment = interArea / max(min(det.rect.width * det.rect.height,
                                                      other.rect.width * other.rect.height), 0.000001)
                if iou > 0.45 || containment > 0.72 {
                    duplicate = true
                    break
                }
            }
            if !duplicate { kept.append(det) }
            if kept.count >= 400 { break }
        }
        return kept
    }

    /// Coarse 4x4x4 color histogram of a normalized rect, L1 normalized.
    func appearance(image: CIImage, normalizedRect rect: CGRect) -> [Float] {
        let extent = image.extent
        let crop = CGRect(x: extent.origin.x + rect.minX * extent.width,
                          y: extent.origin.y + (1 - rect.maxY) * extent.height,
                          width: max(2, rect.width * extent.width),
                          height: max(2, rect.height * extent.height))
            .intersection(extent)
        guard !crop.isNull, crop.width > 1, crop.height > 1,
              let cg = ciContext.createCGImage(image, from: crop) else {
            return [Float](repeating: 0, count: 64)
        }
        // Downsample to 16x16 and histogram.
        let side = 16
        var pixels = [UInt8](repeating: 0, count: side * side * 4)
        guard let ctx = CGContext(data: &pixels, width: side, height: side,
                                  bitsPerComponent: 8, bytesPerRow: side * 4,
                                  space: CGColorSpaceCreateDeviceRGB(),
                                  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        else { return [Float](repeating: 0, count: 64) }
        ctx.draw(cg, in: CGRect(x: 0, y: 0, width: side, height: side))
        var hist = [Float](repeating: 0, count: 64)
        for i in 0..<(side * side) {
            let r = Int(pixels[i * 4]) >> 6
            let g = Int(pixels[i * 4 + 1]) >> 6
            let b = Int(pixels[i * 4 + 2]) >> 6
            hist[(r << 4) | (g << 2) | b] += 1
        }
        let total = max(1, hist.reduce(0, +))
        return hist.map { $0 / total }
    }

    /// JPEG-ready thumbnail crop for a normalized rect.
    func thumbnail(pixelBuffer: CVPixelBuffer, normalizedRect rect: CGRect) -> UIImage? {
        let image = CIImage(cvPixelBuffer: pixelBuffer)
        let extent = image.extent
        let pad: CGFloat = 0.15
        let padded = rect.insetBy(dx: -rect.width * pad, dy: -rect.height * pad)
        let crop = CGRect(x: extent.origin.x + padded.minX * extent.width,
                          y: extent.origin.y + (1 - padded.maxY) * extent.height,
                          width: padded.width * extent.width,
                          height: padded.height * extent.height)
            .intersection(extent)
        guard !crop.isNull, crop.width > 2, crop.height > 2,
              let cg = ciContext.createCGImage(image, from: crop) else { return nil }
        return UIImage(cgImage: cg)
    }

    static func appearanceDistance(_ a: [Float], _ b: [Float]) -> Float {
        guard a.count == b.count, !a.isEmpty else { return 1 }
        var sum: Float = 0
        for i in a.indices { sum += abs(a[i] - b[i]) }
        return sum / 2   // 0 = identical, 1 = disjoint
    }
}
