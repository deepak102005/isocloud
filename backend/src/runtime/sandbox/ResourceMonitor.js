export class ResourceMonitor {
  constructor() {
    this.startNs = process.hrtime.bigint();
    this.startCpu = process.cpuUsage();
  }

  elapsedMs() {
    return Number((Number(process.hrtime.bigint() - this.startNs) / 1e6).toFixed(3));
  }

  cpuTimeMs() {
    const diff = process.cpuUsage(this.startCpu);
    return Number(((diff.user + diff.system) / 1000).toFixed(3));
  }

  workerMemoryBytes() {
    return process.memoryUsage().rss;
  }
}
