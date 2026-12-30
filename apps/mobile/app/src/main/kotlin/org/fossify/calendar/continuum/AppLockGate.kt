package org.fossify.calendar.continuum

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.os.Bundle
import androidx.biometric.BiometricManager

/**
 * App-wide lock: every screen is covered by [AppLockActivity] while locked.
 *
 * Locked at process start when a PIN is set, and again on return after the idle period.
 * Any activity that starts while locked brings the lock screen to the front, so a deep link
 * cannot slip past it.
 */
object AppLockGate {
    private var installed = false
    private var startedCount = 0
    private var locked = false

    fun install(app: Application) {
        if (installed) return
        installed = true
        locked = AppLockStore(app).isEnabled
        app.registerActivityLifecycleCallbacks(object : Application.ActivityLifecycleCallbacks {
            override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

            override fun onActivityStarted(activity: Activity) {
                if (activity is AppLockActivity) return
                val store = AppLockStore(activity)
                if (!store.isEnabled) {
                    locked = false
                    return
                }
                val idle = store.record()?.idleMinutes ?: AppLockPin.DEFAULT_IDLE_MINUTES
                if (startedCount == 0 && AppLockPin.idleLockDue(store.lastActiveMs, System.currentTimeMillis(), idle)) {
                    locked = true
                }
                startedCount++
                if (locked) {
                    activity.startActivity(
                        Intent(activity, AppLockActivity::class.java).addFlags(
                            Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or Intent.FLAG_ACTIVITY_NO_ANIMATION,
                        ),
                    )
                }
            }

            override fun onActivityResumed(activity: Activity) = Unit
            override fun onActivityPaused(activity: Activity) = Unit

            override fun onActivityStopped(activity: Activity) {
                startedCount = (startedCount - 1).coerceAtLeast(0)
                if (startedCount == 0) AppLockStore(activity).lastActiveMs = System.currentTimeMillis()
            }

            override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
            override fun onActivityDestroyed(activity: Activity) = Unit
        })
    }

    fun isLocked(): Boolean = locked

    /** True when the device has strong biometrics enrolled and usable for the lock. */
    fun canUseBiometric(context: Context): Boolean =
        BiometricManager.from(context).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) ==
            BiometricManager.BIOMETRIC_SUCCESS

    /** Called by the lock screen after a correct PIN or biometric. */
    fun markUnlocked(app: Application) {
        locked = false
        AppLockStore(app).lastActiveMs = System.currentTimeMillis()
    }
}
