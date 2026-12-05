package com.talkwifi

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.ServiceCompat

/** Фоновая служба: держит связь с устройствами рядом, пока приложение свёрнуто или закрыто. */
class TalkService : Service() {
    companion object { @Volatile var instance: TalkService? = null }
    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, startId: Int): Int {
        instance = this
        if (i?.action == "stop") {
            Core.shutdown(); ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY
        }
        if (i?.action == "decline") { Core.declineRing(); return START_STICKY }
        refresh()
        Core.ensureStarted()
        return START_STICKY
    }
    /** Обновить тип службы: во время звонка добавляются микрофон/камера. */
    fun refresh() {
        val call = Core.state == "talk"
        var types = ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
        if (call) types = types or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE or (if (Core.mode == "v") ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA else 0)
        try { ServiceCompat.startForeground(this, 1, Notifs.service(this, call), types) }
        catch (e: Exception) {
            try { ServiceCompat.startForeground(this, 1, Notifs.service(this, call), ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE) } catch (e2: Exception) {}
        }
    }
    override fun onDestroy() { instance = null; super.onDestroy() }
}
