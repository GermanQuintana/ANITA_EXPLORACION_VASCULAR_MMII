import AVFoundation
import AppKit
import Speech
@preconcurrency import WebKit

// The web layer receives text only. Never fall back to a network recognizer.
final class LocalDictation {
  private let engine = AVAudioEngine()
  private var recognizer: SFSpeechRecognizer?
  private var request: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?
  private let lock = NSLock()
  private var tap = false
  private var version = 0, cycle = 0, failed = 0
  private var timer: Timer?
  private var line = ""
  var emit: (String, String, Int) -> Void = { _, _, _ in }
  private var english = false
  private var sid = 0
  func stop() {
    version += 1
    cycle += 1
    timer?.invalidate()
    if tap {
      engine.stop()
      engine.inputNode.removeTap(onBus: 0)
      tap = false
    }
    lock.lock()
    let old = request
    request = nil
    lock.unlock()
    old?.endAudio()
    task?.cancel()
    task = nil
    recognizer = nil
    line = ""
  }
  private func fail(_ es: String, _ en: String) {
    emit("error", english ? en : es, sid)
    stop()
  }
  func start(_ lang: String, _ id: Int) {
    stop()
    sid = id
    english = lang.hasPrefix("en")
    failed = 0
    let now = version
    guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: lang)),
      recognizer.supportsOnDeviceRecognition
    else {
      fail(
        "No hay reconocimiento local para este idioma en este Mac.",
        "On-device recognition is unavailable for this language.")
      return
    }
    self.recognizer = recognizer
    SFSpeechRecognizer.requestAuthorization { [weak self] status in
      DispatchQueue.main.async {
        guard let self = self, self.version == now else { return }
        guard status == .authorized else {
          self.fail(
            "Falta permiso de reconocimiento de voz.", "Speech recognition permission required.")
          return
        }
        AVCaptureDevice.requestAccess(for: .audio) { granted in
          DispatchQueue.main.async {
            guard self.version == now else { return }
            guard granted else {
              self.fail("Falta permiso para el micrófono.", "Microphone permission required.")
              return
            }
            self.listen()
          }
        }
      }
    }
  }
  private func listen() {
    let input = engine.inputNode
    let format = engine.inputNode.outputFormat(forBus: 0)
    guard format.channelCount > 0, format.sampleRate > 0 else {
      fail("No se encontró micrófono.", "No microphone found.")
      return
    }
    input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] audio, _ in
      guard let self = self else { return }
      self.lock.lock()
      self.request?.append(audio)
      self.lock.unlock()
    }
    tap = true
    engine.prepare()
    do { try engine.start() } catch {
      fail("No se pudo iniciar el micrófono.", "Unable to start the microphone.")
      return
    }
    next()
  }
  private func next() {
    guard let r = recognizer, r.supportsOnDeviceRecognition else {
      fail("Voz local no disponible.", "Local speech unavailable.")
      return
    }
    timer?.invalidate()
    cycle += 1
    let n = cycle
    let req = SFSpeechAudioBufferRecognitionRequest()
    req.requiresOnDeviceRecognition = true
    req.shouldReportPartialResults = true
    req.contextualStrings =
      english
      ? [
        "saphenofemoral", "saphenopopliteal", "great saphenous", "Giacomini", "common femoral",
        "popliteal", "Valsalva", "generate PDF", "incompetent", "peroneal", "tibial",
        "compressible", "competent", "thrombosis", "thrombosed", "in the thigh", "left", "right",
      ]
      : [
        "safenofemoral", "safenopoplítea", "safena magna", "safena menor", "femoral común",
        "Giacomini", "poplítea", "Valsalva", "gemelares", "peroneas", "tibiales", "incompetente",
        "compresible", "reflujo", "generar PDF", "válvula preterminal", "trombosis",
        "competente", "trombosada", "femoral profunda", "en el muslo", "izquierda", "derecha",
      ]
    line = ""
    lock.lock()
    let old = request
    request = req
    lock.unlock()
    old?.endAudio()
    task?.cancel()
    let began = Date()
    task = r.recognitionTask(with: req) { [weak self] result, error in
      DispatchQueue.main.async {
        guard let self = self, self.cycle == n else { return }
        if let result = result {
          let text = result.bestTranscription.formattedString
          if !text.isEmpty && self.line != text {
            self.line = text
            self.failed = 0
            self.emit("partial", text, self.sid)
            self.timer?.invalidate()
            self.timer = Timer.scheduledTimer(withTimeInterval: 1.55, repeats: false) {
              [weak self] _ in
              if let self = self, self.cycle == n { self.finish() }
            }
          }
          if result.isFinal {
            self.finish()
            return
          }
        }
        if error != nil {
          if !self.line.isEmpty {
            self.finish()
            return
          }
          self.failed = Date().timeIntervalSince(began) < 3 ? self.failed + 1 : 0
          if self.failed > 3 {
            self.fail(
              "Voz local interrumpida. Revisa los permisos y el idioma del dictado en Ajustes del Sistema.",
              "Local speech interrupted. Check permissions and the dictation language in System Settings."
            )
            return
          }
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            if self.cycle == n { self.next() }
          }
        }
      }
    }
  }
  private func finish() {
    if !line.isEmpty { emit("final", line, sid) }
    next()
  }
}

final class Controller: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler,
  WKNavigationDelegate, WKUIDelegate
{
  var window: NSWindow!
  var view: WKWebView!
  let speech = LocalDictation()
  let check = CommandLine.arguments.contains("--self-test")
  var en = false, closing = false
  func applicationDidFinishLaunching(_ note: Notification) {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.userContentController.add(self, name: "carto")
    let visible = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1400, height: 920)
    let size = NSRect(
      x: 0, y: 0, width: min(1510, visible.width - 18), height: min(965, visible.height - 50))
    view = WKWebView(frame: size, configuration: config)
    view.navigationDelegate = self
    view.uiDelegate = self
    window = NSWindow(
      contentRect: size, styleMask: [.titled, .resizable, .closable, .miniaturizable],
      backing: .buffered, defer: false)
    window.contentView = view
    window.minSize = NSSize(width: 750, height: 640)
    window.title = "CartoVena · 1.2"
    window.delegate = self
    window.center()
    let menu = NSMenu()
    for (name, items) in [
      ("CartoVena", [("Cerrar / Quit", #selector(NSApplication.terminate(_:)), "q")]),
      (
        "Editar / Edit",
        [
          ("Deshacer / Undo", Selector(("undo:")), "z"),
          ("Cortar / Cut", #selector(NSText.cut(_:)), "x"),
          ("Copiar / Copy", #selector(NSText.copy(_:)), "c"),
          ("Pegar / Paste", #selector(NSText.paste(_:)), "v"),
          ("Seleccionar todo / Select all", #selector(NSText.selectAll(_:)), "a"),
        ]
      ),
    ] {
      let sub = NSMenu(title: name)
      let item = NSMenuItem()
      item.submenu = sub
      menu.addItem(item)
      for (label, action, key) in items {
        sub.addItem(withTitle: label, action: action, keyEquivalent: key)
      }
    }
    NSApp.mainMenu = menu
    if !check {
      window.makeKeyAndOrderFront(nil)
      NSApp.activate(ignoringOtherApps: true)
    }
    speech.emit = { [weak self] type, text, id in self?.js("cartoSpeech", [type, text, id]) }
    if let file = Bundle.main.url(forResource: "CartoVena", withExtension: "html") {
      view.loadFileURL(file, allowingReadAccessTo: file)
    }
    if check {
      DispatchQueue.main.asyncAfter(deadline: .now() + 22) {
        print("SELF TEST TIMEOUT")
        exit(1)
      }
    }
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    if check {
      view.evaluateJavaScript(
        """
        if (!window.crypto.subtle) throw Error("WebCrypto unavailable");
        const el = document.getElementById('typed');
        el.value = 'La vena femoral común derecha se encuentra permeable y competente.';
        el.dispatchEvent(new Event('input',{bubbles:true}));
        """
      ) { _, err in
        if let err = err {
          print(err)
          exit(1)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.25) {
          self.view.evaluateJavaScript(
            "document.querySelector('#listen').click()", completionHandler: nil)
        }
      }
    }
  }
  private func testSpeech(_ id: Int) {
    // Test the same native bridge as real dictation without starting an audio session.
    speech.emit("partial", "Safena magna", id)
    speech.emit("final", "Safena magna derecha en muslo incompetente de seis milímetros.", id)
    speech.emit("partial", "Poplítea derecha con trombosis", id)
    view.evaluateJavaScript(
      """
      document.querySelector('#listen').click();
      function checkMap(id, color) {
        if (!document.querySelector('[data-v="' + id + '"] path[stroke="' + color + '"]')) throw Error('Map ' + id);
      }
      checkMap('fc','#155ee1');
      checkMap('m','#d52a3e');
      checkMap('po','#874cc8');
      checkMap('k','#b2b9c3');
      document.querySelector('[data-a=report]').click();
      for (const word of ['Competente','Incompetente','6 mm','Trombosis','3 / 28']) {
        if (!document.querySelector('#report').innerText.includes(word)) throw Error('Report ' + word);
      }
      if (document.querySelector('#feedback .warn')) throw Error('Pending phrase');
      document.querySelector('[data-a=more]').click();
      document.querySelector('[data-a=draft]').click();
      document.querySelector('#f-pass').value = document.querySelector('#f-again').value = 'synthetic-test-only';
      document.querySelector('[data-a=encrypt]').click()
      """
    ) { _, err in
      if let err = err {
        print(err)
        exit(1)
      }
      print("WKWebView auto-input, speech bridge, stop, 4 colors, report OK")
      print(
        "On-device ES supported",
        SFSpeechRecognizer(locale: Locale(identifier: "es-ES"))?.supportsOnDeviceRecognition
          == true,
        "already authorized", SFSpeechRecognizer.authorizationStatus() == .authorized)
    }
  }
  func webView(
    _ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if let url = navigationAction.request.url, url.scheme == "https",
      ["pmc.ncbi.nlm.nih.gov", "pubmed.ncbi.nlm.nih.gov"].contains(url.host ?? "")
    {
      NSWorkspace.shared.open(url)
    }
    return nil
  }
  func js(_ name: String, _ args: [Any]) {
    guard let bytes = try? JSONSerialization.data(withJSONObject: args),
      let data = String(data: bytes, encoding: .utf8)
    else { return }
    view.evaluateJavaScript("window." + name + "(..." + data + ")", completionHandler: nil)
  }
  func webView(
    _ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void
  ) {
    let picker = NSOpenPanel()
    picker.allowsMultipleSelection = false
    picker.canChooseDirectories = false
    picker.beginSheetModal(for: window) { result in
      completionHandler(result == .OK ? picker.urls : nil)
    }
  }
  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame, view.url?.isFileURL == true,
      let data = message.body as? [String: Any], let a = data["action"] as? String
    else { return }
    switch a {
    case "stop": speech.stop()
    case "lang": en = data["en"] as? Bool ?? false
    case "listen":
      if let lang = data["lang"] as? String, let id = data["id"] as? Int {
        if check { testSpeech(id) } else { speech.start(lang, id) }
      }
    case "copy":
      if let s = data["text"] as? String {
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(s, forType: .string)
      }
    case "save", "share":
      guard let code = data["content"] as? String, let bytes = Data(base64Encoded: code),
        let file = data["file"] as? String, file.hasPrefix("CartoVena_"), !file.contains("/"),
        file.hasSuffix(".pdf") || file.hasSuffix(".png") || file.hasSuffix(".cartovena")
      else { return }
      if check {
        if file.hasSuffix(".cartovena") {
          guard bytes.starts(with: Data("CV01".utf8)) else { exit(1) }
          print("WKWebView encrypted draft", bytes.count)
          view.evaluateJavaScript(
            "document.querySelector('[data-a=pdf]').click()", completionHandler: nil)
          return
        }
        let pass = bytes.starts(with: Data("%PDF".utf8)) && bytes.count > 30000
        print("WKWebView PDF", bytes.count, pass)
        exit(pass ? 0 : 1)
      }
      do {
        let folder = try FileManager.default.url(
          for: .downloadsDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let filename = file as NSString
        let url = folder.appendingPathComponent(
          filename.deletingPathExtension + "_" + String(UUID().uuidString.prefix(6)) + "."
            + filename.pathExtension)
        try bytes.write(to: url, options: .withoutOverwriting)
        js("cartoSaved", [true, url.lastPathComponent])
        if a == "share" {
          let picker = NSSharingServicePicker(items: [url])
          picker.show(
            relativeTo: NSRect(x: view.bounds.width - 120, y: 50, width: 1, height: 1), of: view,
            preferredEdge: .maxY)
        }
      } catch { js("cartoSaved", [false, error.localizedDescription]) }
    default: break
    }
  }
  func windowShouldClose(_ sender: NSWindow) -> Bool {
    NSApp.terminate(nil)
    return false
  }
  func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
    if closing { return .terminateNow }
    view.evaluateJavaScript("window.cartoDirty?.()") { [weak self] result, _ in
      guard let self = self else { return }
      if result as? Bool == true {
        let alert = NSAlert()
        alert.messageText = self.en ? "Close this exam?" : "¿Cerrar la exploración?"
        alert.informativeText =
          self.en
          ? "Unsaved session data will be lost." : "Se perderán los datos de sesión sin exportar."
        alert.addButton(withTitle: self.en ? "Cancel" : "Cancelar")
        alert.addButton(withTitle: self.en ? "Close" : "Cerrar")
        if alert.runModal() == .alertFirstButtonReturn {
          sender.reply(toApplicationShouldTerminate: false)
          return
        }
      }
      self.closing = true
      self.speech.stop()
      sender.reply(toApplicationShouldTerminate: true)
    }
    return .terminateLater
  }
}
let app = NSApplication.shared
let controller = Controller()
app.delegate = controller
app.setActivationPolicy(controller.check ? .accessory : .regular)
app.run()
