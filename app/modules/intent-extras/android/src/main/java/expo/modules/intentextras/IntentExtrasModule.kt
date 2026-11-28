package expo.modules.intentextras

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Hands the intent that opened the app (Stremio's "external player": the stream URL plus extras such as
// "title", "subs" and "subs.name") to JavaScript. Values become strings or lists of strings.
class IntentExtrasModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("IntentExtras")
    Events("onIntent")

    Function("getInitialIntent") {
      appContext.currentActivity?.intent?.let { describe(it) }
    }

    OnNewIntent { intent ->
      sendEvent("onIntent", describe(intent))
    }
  }

  private fun describe(intent: Intent): Map<String, Any?> {
    val extras = mutableMapOf<String, Any?>()
    intent.extras?.let { bundle ->
      for (key in bundle.keySet()) extras[key] = valueOf(bundle, key)
    }
    return mapOf(
      "action" to intent.action,
      "data" to intent.dataString,
      "type" to intent.type,
      "extras" to extras,
    )
  }

  @Suppress("DEPRECATION")
  private fun valueOf(bundle: Bundle, key: String): Any? =
    when (val v = bundle.get(key)) {
      null -> null
      is String -> v
      is Uri -> v.toString()
      is Array<*> -> v.mapNotNull { it?.toString() }
      is List<*> -> v.mapNotNull { it?.toString() }
      else -> v.toString()
    }
}
