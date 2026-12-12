package app.optimus.listener

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import org.vosk.android.StorageService
import java.io.IOException

/**
 * Foreground service that runs Vosk offline keyword spotting for "optimus".
 * On detection it vibrates + beeps, then brings MainActivity to the front
 * (which launches the chosen target app).
 */
class WakeWordService : Service(), RecognitionListener {

    companion object {
        private const val TAG = "OptimusService"
        private const val CHANNEL_ID = "optimus_listening"
        private const val NOTIF_ID = 1
        const val ACTION_WAKE = "app.optimus.listener.WAKE_DETECTED"
        const val EXTRA_WAKE = "wake_detected"
        @Volatile var isRunning: Boolean = false
    }

    private var model: Model? = null
    private var speechService: SpeechService? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    @Volatile private var lastTriggerAt = 0L

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForegroundWithNotification()
        if (speechService == null) {
            startListening()
        }
        isRunning = true
        return START_STICKY
    }

    private fun startForegroundWithNotification() {
        val openIntent = PendingIntent.getActivity(
            this, 0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Optimus sun raha hai")
            .setContentText("'Optimus' bolo — target app khul jayegi")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(openIntent)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
        } else {
            startForeground(NOTIF_ID, notification)
        }
    }

    private fun createChannel() {
        val channel = NotificationChannel(
            CHANNEL_ID, "Optimus Listening", NotificationManager.IMPORTANCE_LOW
        ).apply { description = "Optimus wake word listener chalu hai" }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    private fun startListening() {
        StorageService.unpack(this, "model", "model",
            { unpackedModel: Model ->
                model = unpackedModel
                try {
                    val rec = Recognizer(unpackedModel, 16000.0f, "[\"optimus\", \"[unk]\"]")
                    speechService = SpeechService(rec, 16000.0f)
                    speechService?.startListening(this)
                    Log.i(TAG, "Listening started")
                } catch (e: IOException) {
                    Log.e(TAG, "Recognizer failed", e)
                }
            },
            { e: IOException -> Log.e(TAG, "Model unpack failed", e) }
        )
    }

    // ---- RecognitionListener ----

    override fun onPartialResult(hypothesis: String?) {
        checkHypothesis(hypothesis, "partial")
    }

    override fun onResult(hypothesis: String?) {
        checkHypothesis(hypothesis, "text")
    }

    override fun onFinalResult(hypothesis: String?) {
        checkHypothesis(hypothesis, "text")
    }

    override fun onError(exception: Exception?) {
        Log.e(TAG, "Recognition error", exception)
        // Try to restart listening after a short pause.
        mainHandler.postDelayed({
            try {
                speechService?.startListening(this)
            } catch (t: Throwable) {
                Log.e(TAG, "Restart failed", t)
            }
        }, 1000)
    }

    override fun onTimeout() {
        try {
            speechService?.startListening(this)
        } catch (t: Throwable) {
            Log.e(TAG, "Restart on timeout failed", t)
        }
    }

    private fun checkHypothesis(hypothesis: String?, key: String) {
        if (hypothesis.isNullOrBlank()) return
        val text = try {
            JSONObject(hypothesis).optString(key, "")
        } catch (e: Exception) {
            ""
        }
        if (text.trim() == "optimus") {
            val now = System.currentTimeMillis()
            if (now - lastTriggerAt < 3000) return // debounce
            lastTriggerAt = now
            onWakeWord()
        }
    }

    private fun onWakeWord() {
        Log.i(TAG, "Wake word detected!")
        vibrateAndBeep()
        // Bring our activity to the front; it shows "Sun raha hu…" and launches the target app.
        val intent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            putExtra(EXTRA_WAKE, true)
        }
        try {
            startActivity(intent)
        } catch (t: Throwable) {
            Log.e(TAG, "Could not bring activity to front", t)
        }
        // Also broadcast in case the activity is already alive.
        sendBroadcast(Intent(ACTION_WAKE).setPackage(packageName))
    }

    private fun vibrateAndBeep() {
        try {
            val vibrator: Vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                (getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            }
            vibrator.vibrate(VibrationEffect.createOneShot(200, VibrationEffect.DEFAULT_AMPLITUDE))
        } catch (t: Throwable) {
            Log.w(TAG, "Vibrate failed", t)
        }
        try {
            val tone = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80)
            tone.startTone(ToneGenerator.TONE_PROP_BEEP, 180)
            mainHandler.postDelayed({ tone.release() }, 400)
        } catch (t: Throwable) {
            Log.w(TAG, "Beep failed", t)
        }
    }

    override fun onDestroy() {
        try {
            speechService?.stop()
            speechService?.shutdown()
        } catch (t: Throwable) {
            Log.w(TAG, "Speech service shutdown failed", t)
        }
        speechService = null
        model?.close()
        model = null
        isRunning = false
        super.onDestroy()
    }
}
