package org.fossify.calendar.continuum

import android.os.Bundle
import androidx.core.view.isVisible
import org.fossify.calendar.R
import org.fossify.calendar.activities.SimpleActivity
import org.fossify.calendar.databinding.ActivityAppLockSettingsBinding
import org.fossify.commons.extensions.updateTextColors
import org.fossify.commons.extensions.viewBinding
import org.fossify.commons.helpers.NavigationIcon

/** Turn the app lock on, change its PIN or idle timeout, use biometrics, or turn it off. */
class AppLockSettingsActivity : SimpleActivity() {
    private val binding by viewBinding(ActivityAppLockSettingsBinding::inflate)
    private val store by lazy { AppLockStore(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(binding.root)
        setupEdgeToEdge(padBottomSystem = listOf(binding.appLockSettingsNestedScrollview))
        setupMaterialScrollListener(binding.appLockSettingsNestedScrollview, binding.appLockSettingsAppbar)
        bind()
    }

    override fun onResume() {
        super.onResume()
        setupTopAppBar(topAppBar = binding.appLockSettingsAppbar, navigationIcon = NavigationIcon.Arrow)
        updateTextColors(binding.appLockSettingsHolder)
    }

    private fun bind(): Unit = with(binding) {
        val existing = store.record()
        val biometricOk = AppLockGate.canUseBiometric(this@AppLockSettingsActivity)
        appLockStatusText.setText(
            if (existing != null) R.string.continuum_app_lock_on else R.string.continuum_app_lock_off,
        )
        appLockCurrentPin.isVisible = existing != null
        appLockTurnOff.isVisible = existing != null
        appLockIdle.setText((existing?.idleMinutes ?: AppLockPin.DEFAULT_IDLE_MINUTES).toString())
        appLockBiometric.isChecked = store.biometricEnabled && biometricOk
        appLockBiometric.isEnabled = biometricOk
        appLockBiometricUnavailable.isVisible = !biometricOk
        appLockSave.setOnClickListener { save() }
        appLockTurnOff.setOnClickListener { turnOff() }
    }

    private fun save(): Unit = with(binding) {
        val idle = appLockIdle.text.toString().toIntOrNull()
        if (idle == null || idle < 0 || idle > MAX_IDLE_MINUTES) {
            appLockMessage.setText(R.string.continuum_app_lock_idle_invalid)
            return
        }
        val biometric = appLockBiometric.isChecked && AppLockGate.canUseBiometric(this@AppLockSettingsActivity)
        val existing = store.record()
        val newPin = appLockNewPin.text.toString()
        if (existing != null) {
            val current = appLockCurrentPin.text.toString()
            if (!AppLockPin.verify(current, existing)) {
                appLockMessage.setText(R.string.continuum_app_lock_current_wrong)
                return
            }
        }
        if (existing != null && newPin.isEmpty()) {
            store.save(existing.copy(idleMinutes = idle), biometric)
            return finishSaved()
        }
        if (!AppLockPin.isValidPin(newPin)) {
            appLockMessage.setText(R.string.continuum_app_lock_pin_invalid)
            return
        }
        if (newPin != appLockConfirmPin.text.toString()) {
            appLockMessage.setText(R.string.continuum_app_lock_pin_mismatch)
            return
        }
        store.save(AppLockPin.create(newPin, idle), biometric)
        finishSaved()
    }

    private fun turnOff(): Unit = with(binding) {
        val existing = store.record() ?: return
        if (!AppLockPin.verify(appLockCurrentPin.text.toString(), existing)) {
            appLockMessage.setText(R.string.continuum_app_lock_current_wrong)
            return
        }
        store.save(null, biometric = false)
        appLockMessage.setText(R.string.continuum_app_lock_turned_off)
        bind()
    }

    private fun finishSaved() {
        binding.appLockMessage.setText(R.string.continuum_app_lock_saved)
        binding.appLockCurrentPin.setText("")
        binding.appLockNewPin.setText("")
        binding.appLockConfirmPin.setText("")
        bind()
    }

    companion object {
        private const val MAX_IDLE_MINUTES = 720
    }
}
