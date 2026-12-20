import SwiftUI

private struct TLSTab: Identifiable, Hashable {
    let title: String
    let path: String
    let symbol: String

    var id: String { path }

    static let all: [TLSTab] = [
        TLSTab(title: "Learn", path: "/", symbol: "sparkles.book"),
        TLSTab(title: "Experiments", path: "/experiments", symbol: "flask"),
        TLSTab(title: "Build", path: "/build", symbol: "hammer"),
        TLSTab(title: "Products", path: "/products", symbol: "square.grid.2x2"),
        TLSTab(title: "Security", path: "/security", symbol: "lock.shield"),
    ]
}

struct TLSRootView: View {
    @State private var selectedPath = TLSTab.all[0].path

    var body: some View {
        TabView(selection: $selectedPath) {
            ForEach(TLSTab.all) { tab in
                Group {
                    if selectedPath == tab.path {
                        TLSWebScreen(tab: tab)
                    } else {
                        Color(red: 0.03, green: 0.05, blue: 0.09)
                    }
                }
                    .tabItem {
                        Label(tab.title, systemImage: tab.symbol)
                    }
                    .tag(tab.path)
            }
        }
        .background(Color(red: 0.03, green: 0.05, blue: 0.09))
        .preferredColorScheme(.dark)
    }
}

private struct TLSWebScreen: View {
    let tab: TLSTab
    @State private var isLoading = true
    @State private var reloadID = UUID()

    var body: some View {
        NavigationStack {
            TLSWebsiteView(path: tab.path, reloadID: reloadID, isLoading: $isLoading)
                .ignoresSafeArea(edges: .bottom)
                .overlay(alignment: .top) {
                    if isLoading {
                        ProgressView()
                            .tint(.cyan)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 8)
                            .background(.ultraThinMaterial)
                    }
                }
                .navigationTitle("The Latent Space")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .navigationBarTrailing) {
                        Button {
                            reloadID = UUID()
                        } label: {
                            Image(systemName: "arrow.clockwise")
                        }
                        .accessibilityLabel("Reload page")
                    }
                }
        }
        .toolbarBackground(Color(red: 0.03, green: 0.05, blue: 0.09), for: .navigationBar)
        .toolbarBackground(.visible, for: .navigationBar)
    }
}
