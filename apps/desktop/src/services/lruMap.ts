// Bounded least-recently-used map (no imports: runs under node --test).

export class LruMap<K, V> {
  private readonly items = new Map<K, V>()
  private readonly maxSize: number

  constructor(maxSize: number) {
    if (!Number.isInteger(maxSize) || maxSize < 1) throw new RangeError('maxSize must be a positive integer')
    this.maxSize = maxSize
  }

  get size(): number {
    return this.items.size
  }

  has(key: K): boolean {
    return this.items.has(key)
  }

  /** Reading refreshes recency. */
  get(key: K): V | undefined {
    if (!this.items.has(key)) return undefined
    const value = this.items.get(key) as V
    this.items.delete(key)
    this.items.set(key, value)
    return value
  }

  set(key: K, value: V): this {
    this.items.delete(key)
    this.items.set(key, value)
    while (this.items.size > this.maxSize) {
      const oldest = this.items.keys().next().value as K
      this.items.delete(oldest)
    }
    return this
  }

  delete(key: K): boolean {
    return this.items.delete(key)
  }
}
