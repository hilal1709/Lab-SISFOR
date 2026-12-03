export class CircuitOpenError extends Error {
  constructor() {
    super('Layanan sementara tidak tersedia.')
    this.name = 'CircuitOpenError'
  }
}

// shortcut: circuit state is per server instance; use a shared store if cross-instance coordination is needed.
export class CircuitBreaker {
  private failures = 0
  private retryAt = 0
  private probing = false
  private generation = 0

  async run<T>(action: () => Promise<T>): Promise<T> {
    let probe = false
    if (this.retryAt) {
      if (Date.now() < this.retryAt || this.probing) throw new CircuitOpenError()
      this.probing = true
      probe = true
    }
    const generation = this.generation
    try {
      const result = await action()
      if (generation === this.generation) {
        this.failures = 0
        this.retryAt = 0
      }
      return result
    } catch (error) {
      if (generation === this.generation && ++this.failures >= 3) {
        this.retryAt = Date.now() + 30_000
        this.generation++
      }
      throw error
    } finally {
      if (probe) this.probing = false
    }
  }
}
