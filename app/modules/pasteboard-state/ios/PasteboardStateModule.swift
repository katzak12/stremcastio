import ExpoModulesCore
import UIKit

// UIPasteboard.changeCount goes up whenever anything is copied. Reading it does not show iOS's paste prompt.
public class PasteboardStateModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PasteboardState")

    AsyncFunction("changeCount") { () -> Int in
      return UIPasteboard.general.changeCount
    }.runOnQueue(.main)
  }
}
