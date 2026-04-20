import SwiftUI
import UIKit

// MARK: - Hex Color

extension Color {
    /// Initializes SwiftUI `Color` from hex like `#1677FF` or `1677FF`.
    init(hex: String, opacity: Double = 1.0) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch cleaned.count {
        case 3:
            (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6:
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8:
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (255, 0, 0, 0)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue: Double(b) / 255,
            opacity: Double(a) / 255 * opacity
        )
    }
}

// MARK: - WisyFinance Colors (Light / Dark)

enum WisyFinanceColors {
    // Primary scale (brand 500 = #1677FF)
    static let primary50 = Color(hex: "#EFF6FF")
    static let primary100 = Color(hex: "#DBEAFE")
    static let primary200 = Color(hex: "#BFDBFE")
    static let primary300 = Color(hex: "#93C5FD")
    static let primary400 = Color(hex: "#5BA3FF")
    static let primary500 = Color(hex: "#1677FF")
    static let primary600 = Color(hex: "#0D66E8")
    static let primary700 = Color(hex: "#0954C6")
    static let primary800 = Color(hex: "#0842A0")
    static let primary900 = Color(hex: "#07367F")

    // Neutral (slate-like)
    static let neutral50 = Color(hex: "#F8FAFC")
    static let neutral100 = Color(hex: "#F1F5F9")
    static let neutral200 = Color(hex: "#E2E8F0")
    static let neutral300 = Color(hex: "#CBD5E1")
    static let neutral400 = Color(hex: "#94A3B8")
    static let neutral500 = Color(hex: "#64748B")
    static let neutral600 = Color(hex: "#475569")
    static let neutral700 = Color(hex: "#334155")
    static let neutral800 = Color(hex: "#1E293B")
    static let neutral900 = Color(hex: "#0F172A")

    static let heading = Color(hex: "#111827")

    struct Light {
        static let appBackground = Color(hex: "#F8FAFC")
        static let surface = Color(hex: "#FFFFFF")
        static let border = Color(hex: "#E2E8F0")
        static let textPrimary = Color(hex: "#0F172A")
        static let textSecondary = Color(hex: "#475569")
        static let textDisabled = Color(hex: "#94A3B8")
    }

    struct Dark {
        static let appBackground = Color(hex: "#0B1220")
        static let surface = Color(hex: "#0F172A")
        static let border = Color(hex: "#1F2937")
        static let textPrimary = Color(hex: "#E5E7EB")
        static let textSecondary = Color(hex: "#94A3B8")
        static let textDisabled = Color(hex: "#475569")
    }

    struct Status {
        struct Success {
            static let background = Color(hex: "#DCFCE7")
            static let text = Color(hex: "#166534")
            static let border = Color(hex: "#BBF7D0")
        }
        struct Warning {
            static let background = Color(hex: "#FEF3C7")
            static let text = Color(hex: "#92400E")
            static let border = Color(hex: "#FDE68A")
        }
        struct Error {
            static let background = Color(hex: "#FEF2F2")
            static let text = Color(hex: "#991B1B")
            static let border = Color(hex: "#FECACA")
        }
        struct Info {
            static let background = Color(hex: "#EFF6FF")
            static let text = Color(hex: "#1D4ED8")
            static let border = Color(hex: "#BFDBFE")
        }
    }
}

// MARK: - Typography (Cairo + SF Arabic fallback via system)

enum WisyFinanceTypography {
    static func buttonSemibold() -> Font {
        if UIFont(name: "Cairo-SemiBold", size: 15) != nil {
            return Font.custom("Cairo-SemiBold", size: 15)
        }
        return Font.system(size: 15, weight: .semibold, design: .default)
    }

    static func h1() -> Font {
        if UIFont(name: "Cairo-Bold", size: 28) != nil {
            return Font.custom("Cairo-Bold", size: 28)
        }
        return Font.system(size: 28, weight: .bold, design: .default)
    }

    static func h2() -> Font {
        if UIFont(name: "Cairo-Bold", size: 20) != nil {
            return Font.custom("Cairo-Bold", size: 20)
        }
        return Font.system(size: 20, weight: .bold, design: .default)
    }

    static func h3() -> Font {
        if UIFont(name: "Cairo-SemiBold", size: 17) != nil {
            return Font.custom("Cairo-SemiBold", size: 17)
        }
        return Font.system(size: 17, weight: .semibold, design: .default)
    }

    static func body() -> Font {
        if UIFont(name: "Cairo-Regular", size: 15) != nil {
            return Font.custom("Cairo-Regular", size: 15)
        }
        return Font.system(size: 15, weight: .regular, design: .default)
    }

    static func caption() -> Font {
        if UIFont(name: "Cairo-Regular", size: 12) != nil {
            return Font.custom("Cairo-Regular", size: 12)
        }
        return Font.system(size: 12, weight: .regular, design: .default)
    }

    static func captionMedium() -> Font {
        if UIFont(name: "Cairo-Medium", size: 12) != nil {
            return Font.custom("Cairo-Medium", size: 12)
        }
        return Font.system(size: 12, weight: .medium, design: .default)
    }

    static func mono() -> Font {
        Font.system(size: 11, weight: .regular, design: .monospaced)
    }
}

// MARK: - Button Styles

struct WisyFinancePrimaryButtonStyle: ButtonStyle {
    var isEnabled: Bool = true

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(WisyFinanceTypography.buttonSemibold())
            .foregroundStyle(Color.white)
            .frame(maxWidth: .infinity)
            .frame(height: 48)
            .background(WisyFinanceColors.primary500.opacity(configuration.isPressed ? 0.88 : 1.0))
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .opacity(isEnabled ? 1.0 : 0.4)
    }
}

struct WisyFinanceSecondaryButtonStyle: ButtonStyle {
    var isEnabled: Bool = true
    @Environment(\.colorScheme) private var colorScheme

    func makeBody(configuration: Configuration) -> some View {
        let surface = colorScheme == .dark ? WisyFinanceColors.Dark.surface : WisyFinanceColors.Light.surface
        let border = colorScheme == .dark ? WisyFinanceColors.Dark.border : WisyFinanceColors.Light.border
        return configuration.label
            .font(WisyFinanceTypography.buttonSemibold())
            .foregroundStyle(WisyFinanceColors.primary500)
            .frame(maxWidth: .infinity)
            .frame(height: 48)
            .background(surface)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(border, lineWidth: 1)
            )
            .opacity(isEnabled ? 1.0 : 0.4)
    }
}

struct WisyFinanceGhostButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(WisyFinanceTypography.body())
            .foregroundStyle(WisyFinanceColors.primary500)
            .opacity(configuration.isPressed ? 0.7 : 1.0)
    }
}

// MARK: - Card

struct WisyFinanceCardModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme

    func body(content: Content) -> some View {
        let surface = colorScheme == .dark ? WisyFinanceColors.Dark.surface : WisyFinanceColors.Light.surface
        let border = colorScheme == .dark ? WisyFinanceColors.Dark.border : WisyFinanceColors.Light.border
        content
            .padding(16)
            .background(surface)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(border, lineWidth: 1)
            )
            .shadow(
                color: colorScheme == .dark
                    ? Color.black.opacity(0.4)
                    : Color(hex: "#0F172A").opacity(0.08),
                radius: colorScheme == .dark ? 20 : 16,
                x: 0,
                y: colorScheme == .dark ? 4 : 4
            )
    }
}

extension View {
    func wisyFinanceCard() -> some View {
        modifier(WisyFinanceCardModifier())
    }
}

/// Card container matching spec: surface, border 14, padding 16, shadow.
struct WisyFinanceCardView<Content: View>: View {
    @ViewBuilder var content: () -> Content

    var body: some View {
        content().wisyFinanceCard()
    }
}

// MARK: - Text field (height 44–48, focus ring primary 20%, error + helper)

struct WisyFinanceLabeledField: View {
    var title: String
    @Binding var text: String
    var placeholder: String = ""
    var isFocused: Bool = false
    var errorMessage: String?
    @Environment(\.colorScheme) private var colorScheme

    private var borderColor: Color {
        if errorMessage != nil { return WisyFinanceColors.Status.Error.border }
        let base = colorScheme == .dark ? WisyFinanceColors.Dark.border : WisyFinanceColors.Light.border
        return base
    }

    var body: some View {
        VStack(alignment: .trailing, spacing: 6) {
            Text(title)
                .font(WisyFinanceTypography.caption())
                .foregroundStyle(
                    colorScheme == .dark
                        ? WisyFinanceColors.Dark.textSecondary
                        : WisyFinanceColors.Light.textSecondary
                )
                .frame(maxWidth: .infinity, alignment: .trailing)

            TextField(placeholder, text: $text)
                .font(WisyFinanceTypography.body())
                .multilineTextAlignment(.trailing)
                .frame(minHeight: 44, maxHeight: 48)
                .padding(.horizontal, 12)
                .background(
                    colorScheme == .dark ? WisyFinanceColors.Dark.surface : WisyFinanceColors.Light.surface
                )
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(borderColor, lineWidth: errorMessage != nil ? 1.5 : 1)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(WisyFinanceColors.primary500.opacity(isFocused ? 0.2 : 0), lineWidth: 3)
                )

            if let err = errorMessage, !err.isEmpty {
                Text(err)
                    .font(WisyFinanceTypography.caption())
                    .foregroundStyle(WisyFinanceColors.Status.Error.text)
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }
        }
    }
}

// MARK: - Top bar (title, optional back, bell only if unread > 0)

struct WisyFinanceTopBar: View {
    var title: String
    var onBack: (() -> Void)?
    var unreadCount: Int = 0
    var onNotifications: (() -> Void)?

    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        let fg = colorScheme == .dark ? WisyFinanceColors.Dark.textPrimary : WisyFinanceColors.Light.textPrimary

        HStack {
            if let onBack {
                Button(action: onBack) {
                    Image(systemName: "chevron.backward")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(WisyFinanceColors.primary500)
                }
                .frame(width: 44, height: 44)
            } else {
                Spacer().frame(width: 44, height: 44)
            }

            Spacer(minLength: 8)

            Text(title)
                .font(WisyFinanceTypography.h3())
                .foregroundStyle(fg)
                .lineLimit(1)

            Spacer(minLength: 8)

            if unreadCount > 0, let onNotifications {
                Button(action: onNotifications) {
                    ZStack(alignment: .topTrailing) {
                        Image(systemName: "bell.fill")
                            .font(.system(size: 18))
                            .foregroundStyle(WisyFinanceColors.primary500)
                        Text("\(min(unreadCount, 99))")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.white)
                            .padding(4)
                            .background(WisyFinanceColors.Status.Error.text)
                            .clipShape(Circle())
                            .offset(x: 6, y: -6)
                    }
                }
                .frame(width: 44, height: 44)
            } else {
                Spacer().frame(width: 44, height: 44)
            }
        }
        .padding(.horizontal, 8)
        .frame(height: 52)
    }
}

// MARK: - Badge

struct WisyFinanceBadge: View {
    enum Kind {
        case success, warning, error, info, neutral
    }

    let text: String
    let kind: Kind

    @Environment(\.colorScheme) private var colorScheme

    private var colors: (bg: Color, fg: Color, bd: Color) {
        switch kind {
        case .success:
            return (WisyFinanceColors.Status.Success.background, WisyFinanceColors.Status.Success.text, WisyFinanceColors.Status.Success.border)
        case .warning:
            return (WisyFinanceColors.Status.Warning.background, WisyFinanceColors.Status.Warning.text, WisyFinanceColors.Status.Warning.border)
        case .error:
            return (WisyFinanceColors.Status.Error.background, WisyFinanceColors.Status.Error.text, WisyFinanceColors.Status.Error.border)
        case .info:
            return (WisyFinanceColors.Status.Info.background, WisyFinanceColors.Status.Info.text, WisyFinanceColors.Status.Info.border)
        case .neutral:
            let bg = colorScheme == .dark ? WisyFinanceColors.neutral800 : WisyFinanceColors.neutral100
            let fg = colorScheme == .dark ? WisyFinanceColors.Dark.textSecondary : WisyFinanceColors.Light.textSecondary
            let bd = colorScheme == .dark ? WisyFinanceColors.Dark.border : WisyFinanceColors.Light.border
            return (bg, fg, bd)
        }
    }

    var body: some View {
        Text(text)
            .font(WisyFinanceTypography.captionMedium())
            .foregroundStyle(colors.fg)
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(colors.bg)
            .clipShape(Capsule())
            .overlay(
                Capsule().stroke(colors.bd, lineWidth: 1)
            )
    }
}

// MARK: - Preview helpers (optional)

#if DEBUG
struct WisyFinanceThemePreview: View {
    var body: some View {
        VStack(spacing: 16) {
            Text("عنوان تجريبي")
                .font(WisyFinanceTypography.h1())
            Button("متابعة") {}
                .buttonStyle(WisyFinancePrimaryButtonStyle())
            Button("إلغاء") {}
                .buttonStyle(WisyFinanceSecondaryButtonStyle())
            HStack {
                WisyFinanceBadge(text: "مكتمل", kind: .success)
                WisyFinanceBadge(text: "قيد المراجعة", kind: .warning)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(WisyFinanceColors.Light.appBackground)
    }
}
#endif
