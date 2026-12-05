package com.talkwifi

import android.content.Context
import org.webrtc.*

/** Общие WebRTC-ресурсы приложения. */
object Rtc {
    val egl: EglBase by lazy { EglBase.create() }
    private var factory: PeerConnectionFactory? = null
    fun factory(ctx: Context): PeerConnectionFactory = factory ?: run {
        PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(ctx.applicationContext).createInitializationOptions())
        PeerConnectionFactory.builder()
            .setVideoEncoderFactory(DefaultVideoEncoderFactory(egl.eglBaseContext, true, true))
            .setVideoDecoderFactory(DefaultVideoDecoderFactory(egl.eglBaseContext))
            .createPeerConnectionFactory().also { factory = it }
    }
}

/** Микрофон и камера — один набор на весь звонок, его делят все соединения (нужно для групповых звонков). */
class LocalMedia(ctx: Context, withVideo: Boolean) {
    private val f = Rtc.factory(ctx)
    val audio: AudioTrack = f.createAudioTrack("a", f.createAudioSource(MediaConstraints().apply {
        mandatory.add(MediaConstraints.KeyValuePair("googEchoCancellation", "true"))
        mandatory.add(MediaConstraints.KeyValuePair("googNoiseSuppression", "true"))
    }))
    var video: VideoTrack? = null
    private var cap: CameraVideoCapturer? = null
    private var helper: SurfaceTextureHelper? = null
    private var vsrc: VideoSource? = null

    init {
        if (withVideo) {
            val e = Camera2Enumerator(ctx)
            cap = e.deviceNames.firstOrNull { e.isFrontFacing(it) }?.let { e.createCapturer(it, null) }
                ?: e.deviceNames.firstNotNullOfOrNull { e.createCapturer(it, null) }
            cap?.let { c ->
                helper = SurfaceTextureHelper.create("cap", Rtc.egl.eglBaseContext)
                vsrc = f.createVideoSource(false)
                c.initialize(helper, ctx, vsrc!!.capturerObserver)
                c.startCapture(960, 540, 24)
                video = f.createVideoTrack("v", vsrc)
            }
        }
    }
    fun mute(b: Boolean) { audio.setEnabled(!b) }        // рация: mute(false) пока кнопка нажата
    fun switchCamera() { cap?.switchCamera(null) }
    fun close() {
        try { cap?.stopCapture() } catch (e: Exception) {}
        cap?.dispose(); helper?.dispose(); vsrc?.dispose(); audio.dispose()
    }
}
