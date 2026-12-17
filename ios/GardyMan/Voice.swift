import Foundation
import AVFoundation

/// Arabic voice guidance (Egyptian-flavoured phrasing, ar-EG voice when available).
final class Voice {
    static let shared = Voice()
    private let synthesizer = AVSpeechSynthesizer()

    func speak(_ text: String) {
        guard !synthesizer.isSpeaking else { return }
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "ar-EG")
            ?? AVSpeechSynthesisVoice(language: "ar-SA")
        utterance.rate = 0.52
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .voicePrompt,
                                                         options: [.duckOthers, .mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
        synthesizer.speak(utterance)
    }
}
