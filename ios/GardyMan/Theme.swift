import SwiftUI

enum Theme {
    static let bg = Color(red: 0.043, green: 0.051, blue: 0.063)        // #0b0d10
    static let surface = Color(red: 0.082, green: 0.090, blue: 0.106)
    static let surface2 = Color(red: 0.114, green: 0.125, blue: 0.145)
    static let gold = Color(red: 0.788, green: 0.635, blue: 0.345)      // muted gold
    static let goldBright = Color(red: 0.910, green: 0.769, blue: 0.478)
    static let ink = Color(red: 0.949, green: 0.937, blue: 0.910)
    static let mute = Color(red: 0.631, green: 0.651, blue: 0.678)
    static let line = Color.white.opacity(0.09)
    static let green = Color(red: 0.180, green: 0.800, blue: 0.443)
    static let amber = Color(red: 0.961, green: 0.651, blue: 0.137)
    static let red = Color(red: 0.937, green: 0.353, blue: 0.353)
}

/// GARDY MAN wordmark matching the web 3.0.0 identity: gold shelf mark + spaced caps.
struct Wordmark: View {
    var compact: Bool = false
    var body: some View {
        HStack(spacing: 10) {
            ShelfMark(size: compact ? 30 : 40)
            VStack(alignment: .leading, spacing: 1) {
                Text("GARDY MAN")
                    .font(.system(size: compact ? 17 : 21, weight: .semibold, design: .serif))
                    .tracking(3.2)
                    .foregroundColor(Theme.ink)
                Text("جردي مان")
                    .font(.system(size: compact ? 11 : 13, weight: .medium))
                    .foregroundColor(Theme.gold)
            }
        }
        .environment(\.layoutDirection, .leftToRight)
    }
}

/// Minimal shelf glyph: three uprights on two shelf lines, gold stroke.
struct ShelfMark: View {
    var size: CGFloat = 40
    var body: some View {
        Canvas { ctx, sz in
            let w = sz.width, h = sz.height
            let gold = Theme.gold
            var shelf = Path()
            shelf.move(to: CGPoint(x: w * 0.08, y: h * 0.52))
            shelf.addLine(to: CGPoint(x: w * 0.92, y: h * 0.52))
            shelf.move(to: CGPoint(x: w * 0.08, y: h * 0.90))
            shelf.addLine(to: CGPoint(x: w * 0.92, y: h * 0.90))
            ctx.stroke(shelf, with: .color(gold), lineWidth: max(1.6, w * 0.045))
            let bottles: [(CGFloat, CGFloat, CGFloat)] = [
                (0.16, 0.20, 0.30), (0.38, 0.14, 0.36), (0.60, 0.22, 0.28), (0.80, 0.16, 0.34),
                (0.24, 0.60, 0.28), (0.48, 0.56, 0.32), (0.72, 0.62, 0.26)
            ]
            for (x, y, bh) in bottles {
                let rect = CGRect(x: w * x, y: h * y, width: w * 0.11, height: h * bh)
                let path = Path(roundedRect: rect, cornerRadius: w * 0.03)
                ctx.stroke(path, with: .color(gold), lineWidth: max(1.3, w * 0.038))
            }
        }
        .frame(width: size, height: size)
        .background(Theme.surface)
        .clipShape(RoundedRectangle(cornerRadius: size * 0.24))
        .overlay(RoundedRectangle(cornerRadius: size * 0.24).stroke(Theme.line, lineWidth: 1))
    }
}

struct Card<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        content
            .padding(16)
            .background(Theme.surface)
            .clipShape(RoundedRectangle(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).stroke(Theme.line, lineWidth: 1))
    }
}
