# TLS for iPhone

TLSMobile is a native SwiftUI iOS app shell for The Latent Space. It has native tab navigation for Learn, Experiments, Build, Products, and Security, and loads those TLS sections from `https://thelatentspace.dev` in `WKWebView`. Links to other sites open in Safari.

## Install on your own iPhone for free

1. Install Xcode from the Mac App Store.
2. Open `TLSMobile.xcodeproj`.
3. Connect and unlock your iPhone, then choose it as the run destination in Xcode.
4. In **Signing & Capabilities**, select your Apple Account's **Personal Team**. Xcode can create the personal signing profile.
5. Press **Run** to build and install the app on the connected phone.

Apple allows installing and testing on your own device with a free Apple Account. Personal Team provisioning profiles expire after 7 days, so you need to run it from Xcode again to refresh the installation. [Apple account overview](https://developer.apple.com/help/account/basics/about-your-developer-account)

App Store or TestFlight distribution needs Apple Developer Program membership, currently listed at $99 USD/year. [Apple membership details](https://developer.apple.com/help/account/membership/program-enrollment/)

## Build requirements

- macOS with the full Xcode app installed (not only Command Line Tools)
- iOS 16 or later for the app deployment target
- Apple Account added in Xcode Settings for free personal-device signing

The current build environment has Command Line Tools but does not have the full Xcode app, so the project cannot be compiled or installed here yet.
