package org.fossify.calendar.continuum

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.core.view.isVisible
import org.fossify.calendar.R
import org.fossify.calendar.databinding.ActivityAppLockBinding
import org.fossify.commons.extensions.updateTextColors

/**
 * Full-screen lock shown over the whole app. Unlocks with the PIN, or with biometrics when the
 * user opted in. Back sends the app to the background rather than revealing the calendar.
 */
class AppLockActivity : AppCompatActivity() {
    private lateinit var binding: ActivityAppLockBinding
    private val store by lazy { AppLockStore(this) }
    private val ticker = Handler(Looper.getMainLooper())
    private val tick = object : Runnable {
        override fun run() {
            refreshLockout()
            if (remainingLockoutMs() > 0) ticker.postDelayed(this, 1000L)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        binding = ActivityAppLockBinding.inflate(layoutInflater)
        setContentView(binding.root)
        if (!store.isEnabled) {
            AppLockGate.markUnlocked(application)
            finish()
            return
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                moveTaskToBack(true)
            }
        })
        binding.appLockUnlock.setOnClickListener { checkPin() }
        binding.appLockPin.setOnEditorActionListener { _, _, _ ->
            checkPin()
            true
        }
        val biometricReady = store.biometricEnabled && AppLockGate.canUseBiometric(this)
        binding.appLockBiometric.isVisible = biometricReady
        binding.appLockBiometric.setOnClickListener { showBiometricPrompt() }
        refreshLockout()
        if (biometricReady && remainingLockoutMs() == 0L) showBiometricPrompt()
    }

    override fun onResume() {
        super.onResume()
        updateTextColors(binding.appLockRoot)
    }

    override fun onDestroy() {
        ticker.removeCallbacks(tick)
        super.onDestroy()
    }

    private fun checkPin() {
        val wait = remainingLockoutMs()
        if (wait > 0) {
            refreshLockout()
            return
        }
        val record = store.record() ?: return unlock()
        val pin = binding.appLockPin.text?.toString().orEmpty()
        binding.appLockUnlock.isEnabled = false
        Thread {
            val ok = AppLockPin.verify(pin, record)
            runOnUiThread {
                if (isFinishing) return@runOnUiThread
                binding.appLockUnlock.isEnabled = true
                if (ok) {
                    unlock()
                } else {
                    store.failures = store.failures + 1
                    val lockout = AppLockPin.lockoutMs(store.failures)
                    store.lockedUntilMs = if (lockout > 0) System.currentTimeMillis() + lockout else 0L
                    binding.appLockPin.setText("")
                    binding.appLockStatus.setText(R.string.continuum_app_lock_wrong)
                    refreshLockout()
                }
            }
        }.start()
    }

    private fun unlock() {
        store.failures = 0
        store.lockedUntilMs = 0L
        AppLockGate.markUnlocked(application)
        finish()
    }

    private fun remainingLockoutMs(): Long =
        (store.lockedUntilMs - System.currentTimeMillis()).coerceAtLeast(0L)

    private fun refreshLockout() {
        val wait = remainingLockoutMs()
        val waiting = wait > 0
        binding.appLockUnlock.isEnabled = !waiting
        binding.appLockPin.isEnabled = !waiting
        if (waiting) {
            binding.appLockStatus.text = getString(R.string.continuum_app_lock_wait, ((wait + 999) / 1000).toInt())
            ticker.removeCallbacks(tick)
            ticker.postDelayed(tick, 1000L)
        }
    }

    private fun showBiometricPrompt() {
        val callback = object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                unlock()
            }
        }
        val prompt = BiometricPrompt(this, ContextCompat.getMainExecutor(this), callback)
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle(getString(R.string.continuum_app_lock_title))
            .setNegativeButtonText(getString(R.string.continuum_app_lock_use_pin))
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
            .build()
        prompt.authenticate(info)
    }
}
