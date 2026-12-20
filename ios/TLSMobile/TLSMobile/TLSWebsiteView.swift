import SwiftUI
import UIKit
import WebKit

private let tlsBaseURL = URL(string: "https://thelatentspace.dev")!

struct TLSWebsiteView: UIViewRepresentable {
    let path: String
    let reloadID: UUID
    @Binding var isLoading: Bool

    func makeCoordinator() -> Coordinator {
        Coordinator(isLoading: $isLoading, reloadID: reloadID)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.03, green: 0.05, blue: 0.09, alpha: 1)
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        load(path, in: webView)
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        if webView.accessibilityIdentifier != path {
            load(path, in: webView)
        } else if context.coordinator.lastReloadID != reloadID {
            context.coordinator.lastReloadID = reloadID
            webView.reload()
        }
    }

    private func load(_ path: String, in webView: WKWebView) {
        webView.accessibilityIdentifier = path
        let url = URL(string: path, relativeTo: tlsBaseURL) ?? tlsBaseURL
        webView.load(URLRequest(url: url, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 30))
    }

    final class Coordinator: NSObject, WKNavigationDelegate {
        @Binding private var isLoading: Bool
        var lastReloadID: UUID

        init(isLoading: Binding<Bool>, reloadID: UUID) {
            _isLoading = isLoading
            lastReloadID = reloadID
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            isLoading = true
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            isLoading = false
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            isLoading = false
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            isLoading = false
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.cancel)
                return
            }

            if url.host == tlsBaseURL.host || url.scheme == "about" {
                decisionHandler(.allow)
            } else if ["https", "http"].contains(url.scheme?.lowercased() ?? "") {
                decisionHandler(.cancel)
                UIApplication.shared.open(url)
            } else {
                decisionHandler(.cancel)
            }
        }
    }
}
