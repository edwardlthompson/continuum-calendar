package org.fossify.calendar.continuum

import android.content.Context

/** Persists the app-lock PIN hash, lockout state, idle timestamp and biometric opt-in. */
class AppLockStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun record(): AppLockPin.Record? {
        val salt = prefs.getString(K_SALT, null) ?: return null
        val hash = prefs.getString(K_HASH, null) ?: return null
        return AppLockPin.Record(
            salt = salt,
            hash = hash,
            iterations = prefs.getInt(K_ITERATIONS, AppLockPin.ITERATIONS),
            idleMinutes = prefs.getInt(K_IDLE_MINUTES, AppLockPin.DEFAULT_IDLE_MINUTES),
        )
    }

    val isEnabled: Boolean get() = record() != null

    /** Writes a new PIN record, or clears the lock when `record` is null. */
    fun save(record: AppLockPin.Record?, biometric: Boolean) {
        val edit = prefs.edit()
        if (record == null) {
            edit.remove(K_SALT).remove(K_HASH).remove(K_ITERATIONS).remove(K_IDLE_MINUTES)
            edit.putBoolean(K_BIOMETRIC, false).putInt(K_FAILURES, 0).putLong(K_LOCKED_UNTIL, 0L)
        } else {
            edit.putString(K_SALT, record.salt)
                .putString(K_HASH, record.hash)
                .putInt(K_ITERATIONS, record.iterations)
                .putInt(K_IDLE_MINUTES, record.idleMinutes)
                .putBoolean(K_BIOMETRIC, biometric)
        }
        edit.apply()
    }

    /** Change only the idle timeout or biometric flag of an existing lock. */
    fun updateIdleMinutes(minutes: Int) {
        prefs.edit().putInt(K_IDLE_MINUTES, minutes).apply()
    }

    var biometricEnabled: Boolean
        get() = prefs.getBoolean(K_BIOMETRIC, false)
        set(value) = prefs.edit().putBoolean(K_BIOMETRIC, value).apply()

    var failures: Int
        get() = prefs.getInt(K_FAILURES, 0)
        set(value) = prefs.edit().putInt(K_FAILURES, value).apply()

    var lockedUntilMs: Long
        get() = prefs.getLong(K_LOCKED_UNTIL, 0L)
        set(value) = prefs.edit().putLong(K_LOCKED_UNTIL, value).apply()

    /** Last moment the app had no visible screen; drives the idle lock. 0 means never. */
    var lastActiveMs: Long
        get() = prefs.getLong(K_LAST_ACTIVE, 0L)
        set(value) = prefs.edit().putLong(K_LAST_ACTIVE, value).apply()

    companion object {
        private const val PREFS = "continuum_app_lock"
        private const val K_SALT = "salt"
        private const val K_HASH = "hash"
        private const val K_ITERATIONS = "iterations"
        private const val K_IDLE_MINUTES = "idle_minutes"
        private const val K_BIOMETRIC = "biometric"
        private const val K_FAILURES = "failures"
        private const val K_LOCKED_UNTIL = "locked_until"
        private const val K_LAST_ACTIVE = "last_active"
    }
}
