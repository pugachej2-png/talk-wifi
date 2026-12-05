package com.talkwifi

import android.app.Application

class TalkApp : Application() {
    override fun onCreate() { super.onCreate(); Core.init(this) }
}
