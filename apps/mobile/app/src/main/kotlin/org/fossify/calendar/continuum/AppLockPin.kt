package org.fossify.calendar.continuum

import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * App-lock PIN: stored as a PBKDF2-SHA256 hash, never the PIN itself.
 * Pure JVM (no Android imports) so it runs under unit tests. Mirrors the desktop `appLock.ts` rules.
 */
object AppLockPin {
    const val MIN_LENGTH = 4
    const val MAX_LENGTH = 8
    const val ITERATIONS = 310_000
    const val DEFAULT_IDLE_MINUTES = 5

    private const val KEY_BITS = 256
    private const val SALT_BYTES = 16
    private const val LOCKOUT_FREE_ATTEMPTS = 5
    private const val LOCKOUT_CAP_MS = 15 * 60_000L
    private const val BASE_LOCKOUT_MS = 60_000L
    private val random = SecureRandom()

    data class Record(
        val salt: String,
        val hash: String,
        val iterations: Int,
        val idleMinutes: Int,
    )

    fun isValidPin(pin: String): Boolean =
        pin.length in MIN_LENGTH..MAX_LENGTH && pin.all { it in '0'..'9' }

    /** Builds a record for a new PIN. Throws when the PIN breaks the length or digit rules. */
    fun create(pin: String, idleMinutes: Int = DEFAULT_IDLE_MINUTES): Record {
        require(isValidPin(pin)) { "PIN must be $MIN_LENGTH to $MAX_LENGTH digits" }
        val salt = ByteArray(SALT_BYTES).also { random.nextBytes(it) }
        return Record(
            salt = toHex(salt),
            hash = derive(pin, salt, ITERATIONS),
            iterations = ITERATIONS,
            idleMinutes = idleMinutes,
        )
    }

    fun verify(pin: String, record: Record): Boolean {
        if (!isValidPin(pin)) return false
        val candidate = derive(pin, fromHex(record.salt), record.iterations)
        return MessageDigest.isEqual(candidate.toByteArray(), record.hash.toByteArray())
    }

    /** Wait before the next attempt is allowed after `failures` consecutive wrong PINs. */
    fun lockoutMs(failures: Int): Long {
        val over = failures - LOCKOUT_FREE_ATTEMPTS
        if (over < 0) return 0L
        if (over >= 8) return LOCKOUT_CAP_MS
        return minOf(BASE_LOCKOUT_MS shl over, LOCKOUT_CAP_MS)
    }

    /** True once no activity has been seen for the idle period. Zero or negative disables it. */
    fun idleLockDue(lastActiveMs: Long, nowMs: Long, idleMinutes: Int): Boolean =
        idleMinutes > 0 && nowMs - lastActiveMs >= idleMinutes * 60_000L

    private fun derive(pin: String, salt: ByteArray, iterations: Int): String {
        val spec = PBEKeySpec(pin.toCharArray(), salt, iterations, KEY_BITS)
        try {
            val bytes = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
            return toHex(bytes)
        } finally {
            spec.clearPassword()
        }
    }

    private fun toHex(bytes: ByteArray): String =
        bytes.joinToString("") { "%02x".format(it) }

    private fun fromHex(hex: String): ByteArray {
        require(hex.length % 2 == 0) { "bad hex" }
        return ByteArray(hex.length / 2) { i -> hex.substring(i * 2, i * 2 + 2).toInt(16).toByte() }
    }
}
