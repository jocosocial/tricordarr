package com.tricordarr.push

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.tricordarr.CallAudioEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

/**
 * Handles Decline on the ringing call notification and Hang Up on the in-call one, with no UI and
 * without needing the JS runtime, so both work after the app is swiped away. Clears the local call
 * at once, then posts `/phone/decline/{callID}` with the account's stored token. Swiftarr uses that
 * one endpoint for declining and hanging up, and answers it by sending `phoneCallEnded` to every
 * socket of both parties, which is how a running JS call stack on this device learns the call ended.
 */
class CallActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action
    if (action != ACTION_DECLINE && action != ACTION_HANG_UP) return
    val accountID = intent.getStringExtra(NotificationBuilder.EXTRA_ACCOUNT_ID) ?: return
    val callID = intent.getStringExtra(NotificationBuilder.EXTRA_CONTENT_ID) ?: return
    Log.d(TAG, "$action for call $callID")

    // Stop ringing / release the microphone before the network call, which may be slow or fail.
    NotificationBuilder.cancelContent(context, accountID, callID)
    if (action == ACTION_HANG_UP) {
      CallAudioEngine.stop(context)
      CallServiceController.dismiss(context)
    }

    val pending = goAsync()
    val appContext = context.applicationContext
    CoroutineScope(Dispatchers.IO).launch {
      try {
        val account = PushAccountStore(appContext).load().firstOrNull { it.accountID == accountID }
        if (account == null) {
          Log.w(TAG, "No stored account $accountID to end call $callID")
          return@launch
        }
        val request = Request.Builder()
          .url(account.apiUrl("/phone/decline/$callID"))
          .header("Authorization", "Bearer ${account.token}")
          .post(ByteArray(0).toRequestBody())
          .build()
        PushHttp.apiClient(appContext).newCall(request).execute().use { response ->
          if (!response.isSuccessful) {
            // The server still ends the call when the phone sockets close, so this is not retried.
            Log.w(TAG, "Ending call $callID failed with HTTP ${response.code}")
          }
        }
      } catch (e: Exception) {
        Log.w(TAG, "Ending call $callID failed", e)
      } finally {
        pending.finish()
      }
    }
  }

  companion object {
    private const val TAG = "CallActionReceiver"
    const val ACTION_DECLINE = "com.tricordarr.push.DECLINE_CALL"
    const val ACTION_HANG_UP = "com.tricordarr.push.HANG_UP_CALL"
  }
}
