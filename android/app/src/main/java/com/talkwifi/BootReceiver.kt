package com.talkwifi

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

/** После перезагрузки телефона или обновления приложения снова запускает фоновую службу (если пользователь не нажимал «Выйти»). */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        if ((i.action == Intent.ACTION_BOOT_COMPLETED || i.action == Intent.ACTION_MY_PACKAGE_REPLACED) && Core.shouldAutostart()) {
            try { ContextCompat.startForegroundService(ctx, Intent(ctx, TalkService::class.java)) } catch (e: Exception) { }
        }
    }
}
