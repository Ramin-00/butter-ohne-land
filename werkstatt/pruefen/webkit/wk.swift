import Cocoa
import WebKit
// wk <html> <query> <js-datei> <png> <breite> <hoehe>
let a = CommandLine.arguments
class D: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("[js]", "\(m.body)".prefix(500)) }
}
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let d = D(); let c = WKWebViewConfiguration(); c.userContentController.add(d, name: "log"); c.websiteDataStore = .nonPersistent()
c.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.log.postMessage('ERR '+e.message+' '+e.filename?.slice(-30)+':'+e.lineno));addEventListener('unhandledrejection',e=>webkit.messageHandlers.log.postMessage('REJ '+(e.reason?.stack||e.reason)));for(const k of ['error','warn'])({[k]:0},console[k]=(...x)=>webkit.messageHandlers.log.postMessage(k+' '+x.map(y=>y?.stack||String(y)).join(' ')));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let W = Double(a[5])!, H = Double(a[6])!
let w = WKWebView(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: c)
let win = NSWindow(contentRect: NSRect(x: 40, y: 40, width: W, height: H), styleMask: [.titled], backing: .buffered, defer: false)
win.contentView = w; win.orderBack(nil)
let f = URL(fileURLWithPath: a[1]); var u = URLComponents(url: f, resolvingAgainstBaseURL: false)!; if a[2] != "-" { u.query = a[2] }
w.loadFileURL(u.url!, allowingReadAccessTo: f.deletingLastPathComponent())
let js = try! String(contentsOfFile: a[3], encoding: .utf8)
Task { @MainActor in
  try? await Task.sleep(nanoseconds: 3_000_000_000)
  do { let r = try await w.callAsyncJavaScript(js, arguments: [:], in: nil, contentWorld: .page); print("ERGEBNIS", r ?? "nil") } catch { print("JSFEHLER", error) }
  let img = try? await w.takeSnapshot(configuration: nil)
  if let t = img?.tiffRepresentation, let b = NSBitmapImageRep(data: t) { try? b.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[4])) }
  exit(0)
}
app.run()
