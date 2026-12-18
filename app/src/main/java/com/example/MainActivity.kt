package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.ByteArrayInputStream

class MainActivity : ComponentActivity() {
  private lateinit var webView: WebView
  private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
  private var pendingWebPermissionRequest: PermissionRequest? = null

  private val cameraPermissionLauncher =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      pendingWebPermissionRequest?.let { req ->
        if (granted) req.grant(req.resources) else req.deny()
        pendingWebPermissionRequest = null
      }
      webView.post {
        webView.evaluateJavascript(
          "window.__onAetherCameraPerm && window.__onAetherCameraPerm($granted);",
          null
        )
      }
    }

  private val filePickerLauncher =
    registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
      val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
      fileChooserCallback?.onReceiveValue(uris)
      fileChooserCallback = null
    }

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    window.decorView.setBackgroundColor(Color.BLACK)
    applyImmersive(true)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      try {
        WebView.setDataDirectorySuffix("aether")
      } catch (_: Throwable) {
        // Already initialized in this process
      }
    }

    webView = WebView(this).apply {
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.BLACK)
      settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        allowFileAccess = true
        allowContentAccess = true
        mediaPlaybackRequiresUserGesture = false
        mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        useWideViewPort = true
        loadWithOverviewMode = true
      }

      addJavascriptInterface(AetherNativeBridge(), "AetherNative")

      webViewClient = object : WebViewClient() {
        override fun shouldInterceptRequest(
          view: WebView?,
          request: WebResourceRequest?
        ): WebResourceResponse? {
          val uri = request?.url ?: return null
          if (uri.host == "appassets.androidplatform.net") {
            val rawPath = uri.path?.removePrefix("/")?.ifEmpty { "index.html" } ?: "index.html"
            val assetPath = "public/$rawPath"
            return try {
              val stream = assets.open(assetPath)
              if (request.method.equals("HEAD", ignoreCase = true)) {
                stream.close()
                WebResourceResponse(
                  guessMimeType(rawPath),
                  "UTF-8",
                  200,
                  "OK",
                  mapOf("Access-Control-Allow-Origin" to "*"),
                  ByteArrayInputStream(ByteArray(0))
                )
              } else {
                WebResourceResponse(
                  guessMimeType(rawPath),
                  "UTF-8",
                  200,
                  "OK",
                  mapOf("Access-Control-Allow-Origin" to "*"),
                  stream
                )
              }
            } catch (_: Exception) {
              WebResourceResponse(
                "text/plain",
                "UTF-8",
                404,
                "Not Found",
                emptyMap(),
                ByteArrayInputStream(ByteArray(0))
              )
            }
          }
          return null
        }

        override fun shouldOverrideUrlLoading(
          view: WebView?,
          request: WebResourceRequest?
        ): Boolean {
          return false
        }

        override fun onRenderProcessGone(
          view: WebView?,
          detail: RenderProcessGoneDetail?
        ): Boolean {
          if (view === webView) {
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.destroy()
            recreate()
            return true
          }
          return false
        }
      }

      webChromeClient = object : WebChromeClient() {
        override fun onPermissionRequest(request: PermissionRequest?) {
          if (request == null) return
          runOnUiThread {
            val needsCamera = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
            if (needsCamera && !hasCameraPerm()) {
              pendingWebPermissionRequest = request
              cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
            } else {
              request.grant(request.resources)
            }
          }
        }

        override fun onShowFileChooser(
          webView: WebView?,
          filePathCallback: ValueCallback<Array<Uri>>?,
          fileChooserParams: FileChooserParams?
        ): Boolean {
          this@MainActivity.fileChooserCallback?.onReceiveValue(null)
          this@MainActivity.fileChooserCallback = filePathCallback
          val intent = fileChooserParams?.createIntent()
            ?: Intent(Intent.ACTION_GET_CONTENT).apply { type = "*/*" }
          filePickerLauncher.launch(intent)
          return true
        }
      }
    }

    setContentView(webView)
    webView.loadUrl("https://appassets.androidplatform.net/index.html")

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          if (webView.canGoBack()) {
            webView.goBack()
          } else {
            finish()
          }
        }
      }
    )
  }

  override fun onPause() {
    super.onPause()
    webView.onPause()
  }

  override fun onResume() {
    super.onResume()
    webView.onResume()
    applyImmersive(true)
  }

  override fun onDestroy() {
    if (::webView.isInitialized) {
      (webView.parent as? ViewGroup)?.removeView(webView)
      webView.destroy()
    }
    super.onDestroy()
  }

  private fun hasCameraPerm(): Boolean {
    return ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) ==
      PackageManager.PERMISSION_GRANTED
  }

  private fun applyImmersive(enabled: Boolean) {
    runOnUiThread {
      WindowCompat.setDecorFitsSystemWindows(window, !enabled)
      val controller = WindowCompat.getInsetsController(window, window.decorView)
      controller.systemBarsBehavior =
        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      if (enabled) {
        controller.hide(WindowInsetsCompat.Type.systemBars())
      } else {
        controller.show(WindowInsetsCompat.Type.systemBars())
      }
    }
  }

  private fun guessMimeType(path: String): String {
    return when {
      path.endsWith(".html") -> "text/html"
      path.endsWith(".js") || path.endsWith(".mjs") -> "application/javascript"
      path.endsWith(".css") -> "text/css"
      path.endsWith(".json") -> "application/json"
      path.endsWith(".svg") -> "image/svg+xml"
      path.endsWith(".png") -> "image/png"
      path.endsWith(".jpg") || path.endsWith(".jpeg") -> "image/jpeg"
      path.endsWith(".wasm") -> "application/wasm"
      else -> "application/octet-stream"
    }
  }

  inner class AetherNativeBridge {
    @JavascriptInterface
    fun hasCameraPermission(): Boolean = hasCameraPerm()

    @JavascriptInterface
    fun requestCameraPermission() {
      if (hasCameraPerm()) {
        webView.post {
          webView.evaluateJavascript(
            "window.__onAetherCameraPerm && window.__onAetherCameraPerm(true);",
            null
          )
        }
      } else {
        cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
      }
    }

    @JavascriptInterface
    fun setWakeLock(enabled: Boolean) {
      runOnUiThread {
        if (enabled) {
          window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
          window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
      }
    }

    @JavascriptInterface
    fun setOrientation(mode: String) {
      runOnUiThread {
        requestedOrientation = when (mode) {
          "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
          "portrait" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
          else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
      }
    }

    @JavascriptInterface
    fun setImmersive(enabled: Boolean) {
      applyImmersive(enabled)
    }

    @JavascriptInterface
    fun openExternal(url: String) {
      try {
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
      } catch (_: Exception) {
      }
    }
  }
}
