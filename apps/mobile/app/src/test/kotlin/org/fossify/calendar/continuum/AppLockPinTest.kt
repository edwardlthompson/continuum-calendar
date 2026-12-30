package org.fossify.calendar.continuum

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class AppLockPinTest {
    @Test
    fun `accepts four to eight digits only`() {
        assertTrue(AppLockPin.isValidPin("1234"))
        assertTrue(AppLockPin.isValidPin("12345678"))
        assertFalse(AppLockPin.isValidPin("123"))
        assertFalse(AppLockPin.isValidPin("123456789"))
        assertFalse(AppLockPin.isValidPin("12a4"))
        assertFalse(AppLockPin.isValidPin(""))
    }

    @Test
    fun `create rejects an invalid pin`() {
        assertThrows(IllegalArgumentException::class.java) { AppLockPin.create("12") }
    }

    @Test
    fun `verify accepts the right pin and rejects others`() {
        val record = AppLockPin.create("4321", idleMinutes = 3)
        assertTrue(AppLockPin.verify("4321", record))
        assertFalse(AppLockPin.verify("4322", record))
        assertFalse(AppLockPin.verify("432", record))
        assertEquals(3, record.idleMinutes)
    }

    @Test
    fun `the stored hash never equals the pin and salts differ per record`() {
        val a = AppLockPin.create("1111")
        val b = AppLockPin.create("1111")
        assertNotEquals("1111", a.hash)
        assertNotEquals(a.salt, b.salt)
        assertNotEquals(a.hash, b.hash)
        assertEquals(AppLockPin.ITERATIONS, a.iterations)
    }

    @Test
    fun `lockout is free for five failures then doubles up to fifteen minutes`() {
        assertEquals(0L, AppLockPin.lockoutMs(4))
        assertEquals(60_000L, AppLockPin.lockoutMs(5))
        assertEquals(120_000L, AppLockPin.lockoutMs(6))
        assertEquals(15 * 60_000L, AppLockPin.lockoutMs(9))
        assertEquals(15 * 60_000L, AppLockPin.lockoutMs(500))
    }

    @Test
    fun `idle lock fires after the configured minutes and never when disabled`() {
        val t0 = 1_000_000L
        assertFalse(AppLockPin.idleLockDue(t0, t0 + 4 * 60_000L, 5))
        assertTrue(AppLockPin.idleLockDue(t0, t0 + 5 * 60_000L, 5))
        assertFalse(AppLockPin.idleLockDue(t0, t0 + 999 * 60_000L, 0))
    }
}
