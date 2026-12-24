/**
 * Web Locks stand-in for Node before 24, which has no `navigator.locks` (CI runs 22).
 * Exclusive locks only, first come first served, with `ifAvailable` and `signal`.
 */
if (!globalThis.navigator?.locks) {
  const held = new Set()
  const queues = new Map()

  function run(name, callback) {
    held.add(name)
    return Promise.resolve()
      .then(() => callback({ name, mode: 'exclusive' }))
      .finally(() => {
        held.delete(name)
        queues.get(name)?.shift()?.()
      })
  }

  async function request(name, options, callback) {
    if (!held.has(name)) return run(name, callback)
    if (options.ifAvailable) return callback(null)
    return new Promise((resolve, reject) => {
      const queue = queues.get(name) ?? []
      queues.set(name, queue)
      const start = () => run(name, callback).then(resolve, reject)
      queue.push(start)
      options.signal?.addEventListener('abort', () => {
        const at = queue.indexOf(start)
        if (at < 0) return
        queue.splice(at, 1)
        reject(options.signal.reason)
      })
    })
  }

  if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true })
  Object.defineProperty(globalThis.navigator, 'locks', { value: { request }, configurable: true })
}
