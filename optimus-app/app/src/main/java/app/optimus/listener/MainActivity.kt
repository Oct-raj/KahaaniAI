package app.optimus.listener

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

class MainActivity : AppCompatActivity() {

    private lateinit var statusText: TextView
    private lateinit var toggleButton: Button
    private lateinit var targetText: TextView
    private val handler = Handler(Looper.getMainLooper())

    private val micPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) {
                startListener()
            } else {
                Toast.makeText(this, "Mic permission ke bina Optimus sun nahi sakta", Toast.LENGTH_LONG).show()
            }
        }

    private val wakeReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            handleWake()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.statusText)
        toggleButton = findViewById(R.id.toggleButton)
        targetText = findViewById(R.id.targetText)

        toggleButton.setOnClickListener {
            if (WakeWordService.isRunning) stopListener() else ensureMicThenStart()
        }
        findViewById<Button>(R.id.pickTargetButton).setOnClickListener {
            startActivity(Intent(this, AppPickerActivity::class.java))
        }
        findViewById<Button>(R.id.batteryButton).setOnClickListener {
            openBatteryExemption()
        }

        ensureDefaultTarget()
        updateUi()
        if (intent?.getBooleanExtra(WakeWordService.EXTRA_WAKE, false) == true) {
            handleWake()
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getBooleanExtra(WakeWordService.EXTRA_WAKE, false)) {
            handleWake()
        }
    }

    override fun onResume() {
        super.onResume()
        ContextCompat.registerReceiver(
            this, wakeReceiver, IntentFilter(WakeWordService.ACTION_WAKE),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        updateUi()
    }

    override fun onPause() {
        try {
            unregisterReceiver(wakeReceiver)
        } catch (e: IllegalArgumentException) {
            // already unregistered
        }
        super.onPause()
    }

    /** First run: if no target saved and an app labelled "Muse" exists, make it the default target. */
    private fun ensureDefaultTarget() {
        if (Prefs.targetPackage(this) != null) return
        val pm = packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(intent, 0)
        for (resolveInfo in apps) {
            val label = resolveInfo.loadLabel(pm).toString()
            if (label.equals("Muse", ignoreCase = true)) {
                Prefs.setTarget(this, resolveInfo.activityInfo.packageName, label)
                return
            }
        }
    }

    private fun ensureMicThenStart() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            == PackageManager.PERMISSION_GRANTED
        ) {
            startListener()
        } else {
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1001)
        }
    }

    private fun startListener() {
        ContextCompat.startForegroundService(this, Intent(this, WakeWordService::class.java))
        WakeWordService.isRunning = true
        updateUi()
    }

    private fun stopListener() {
        stopService(Intent(this, WakeWordService::class.java))
        WakeWordService.isRunning = false
        updateUi()
    }

    /** Wake word heard: show "Sun raha hu…" and launch the target app. */
    private fun handleWake() {
        statusText.text = "🎤 Sun raha hu…"
        val pkg = Prefs.targetPackage(this)
        if (pkg == null) {
            Toast.makeText(this, "Pehle target app chuno", Toast.LENGTH_LONG).show()
            return
        }
        handler.postDelayed({
            val launch = packageManager.getLaunchIntentForPackage(pkg)
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(launch)
            } else {
                Toast.makeText(this, "Target app nahi mili: $pkg", Toast.LENGTH_LONG).show()
            }
            updateUi()
        }, 700)
    }

    private fun openBatteryExemption() {
        val pm = getSystemService(PowerManager::class.java)
        if (pm.isIgnoringBatteryOptimizations(packageName)) {
            Toast.makeText(this, "Battery restriction pehle se hata hua hai ✓", Toast.LENGTH_SHORT).show()
            return
        }
        try {
            val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = Uri.parse("package:$packageName")
            }
            startActivity(intent)
        } catch (e: Exception) {
            // Fallback: open the battery optimisation list.
            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
        }
    }

    private fun updateUi() {
        val running = WakeWordService.isRunning
        statusText.text = if (running) {
            "🟢 Sun raha hai — 'Optimus' bolo"
        } else {
            "⚪ Band hai"
        }
        toggleButton.text = if (running) "⏹  Sunna Band Karo" else "▶  Sunna Shuru Karo"
        val label = Prefs.targetLabel(this)
        val pkg = Prefs.targetPackage(this)
        targetText.text = if (label != null) "$label  ($pkg)" else "Koi app nahi chuni — neeche se chuno"
    }
}
