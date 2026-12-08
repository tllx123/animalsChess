import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

/**
 * 容器化部署下的 SQLite 持久化兜底：
 * 平台（Reverhost 等）每次重新部署都会拉起全新容器，可写层里的 sqlite 文件随之消失。
 * 这里把 db 快照到平台自带的 S3 兼容存储，启动时回灌，做到「发版不丢排行榜」。
 *
 * 设计取舍：
 * - 只做整库快照，不引入增量/双写，避免污染 ProfileStore 的同步读写路径；
 * - 上传走 VACUUM INTO 生成一致性副本（WAL 模式下直接拷贝文件会拿到半个事务）；
 * - 写入去抖 + 串行化，单局结束/改名不会打爆存储；
 * - 未配置环境变量时整体降级为空操作，本地开发无感知。
 */

const DEFAULT_SNAPSHOT_KEY = 'snapshots/animals-chess.db';
const DEFAULT_DEBOUNCE_MS = 3000;

export interface SnapshotConfig {
  endpoint: string;
  region: string;
  bucket: string;
  key: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export type RestoreResult = 'disabled' | 'skipped' | 'absent' | 'restored' | 'failed';

function readConfigFromEnv(): SnapshotConfig | null {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return {
    endpoint,
    region: process.env.S3_REGION?.trim() || 'us-east-1',
    bucket,
    key: process.env.S3_SNAPSHOT_KEY?.trim() || DEFAULT_SNAPSHOT_KEY,
    accessKeyId,
    secretAccessKey,
  };
}

function isNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name;
  const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
  return name === 'NoSuchKey' || name === 'NotFound' || status === 404;
}

export class SnapshotStore {
  private readonly config: SnapshotConfig | null;
  private readonly client: S3Client | null;
  private timer: NodeJS.Timeout | null = null;
  private uploading: Promise<void> | null = null;
  private pendingPath: string | null = null;
  private lastUploadAt = 0;
  private failureCount = 0;

  constructor(config: SnapshotConfig | null = readConfigFromEnv()) {
    this.config = config;
    this.client = config
      ? new S3Client({
          endpoint: config.endpoint,
          region: config.region,
          // MinIO / S3 兼容实现必须走 path-style，否则会拼成 bucket.endpoint 解析失败
          forcePathStyle: true,
          credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
          },
        })
      : null;
  }

  public get enabled(): boolean {
    return this.client !== null && this.config !== null;
  }

  /**
   * 启动时回灌快照。
   * 默认只在目标文件不存在时恢复：本地开发机器上已有 db 时不会被云端快照覆盖，
   * 容器里 data 目录是空的，因此每次新容器都会走到恢复逻辑。
   */
  public async restore(dbPath: string, options: { force?: boolean } = {}): Promise<RestoreResult> {
    if (!this.enabled || !this.client || !this.config) return 'disabled';

    const force = options.force ?? process.env.SNAPSHOT_FORCE_RESTORE === '1';
    if (!force && fs.existsSync(dbPath)) {
      console.log('[snapshot] 本地已存在数据库，跳过快照恢复');
      return 'skipped';
    }

    const tmpPath = `${dbPath}.restoring`;
    try {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.rmSync(tmpPath, { force: true });

      const res = await this.client.send(
        new GetObjectCommand({ Bucket: this.config.bucket, Key: this.config.key })
      );
      if (!res.Body) throw new Error('快照响应体为空');

      const bytes = await res.Body.transformToByteArray();
      fs.writeFileSync(tmpPath, bytes);
      fs.renameSync(tmpPath, dbPath);

      console.log(
        `[snapshot] 已从 S3 恢复数据库快照 ${(bytes.byteLength / 1024).toFixed(1)} KB -> ${dbPath}`
      );
      return 'restored';
    } catch (err) {
      fs.rmSync(tmpPath, { force: true });
      if (isNotFoundError(err)) {
        console.log('[snapshot] 云端暂无快照，按空库启动');
        return 'absent';
      }
      console.error('[snapshot] 恢复失败，按空库启动:', err instanceof Error ? err.message : err);
      return 'failed';
    }
  }

  /** 数据变更后调用：去抖后异步上传，绝不阻塞调用方 */
  public schedule(dbPath: string, delayMs = DEFAULT_DEBOUNCE_MS): void {
    if (!this.enabled) return;
    this.pendingPath = dbPath;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const target = this.pendingPath;
      if (!target) return;
      void this.uploadNow(target).catch(() => {
        // uploadNow 内部已记录日志
      });
    }, delayMs);
    // 定时器不应阻止进程退出
    this.timer.unref?.();
  }

  /** 立即上传（用于 SIGTERM / SIGINT 优雅退出；可传入兜底 dbPath 确保静默写入也能同步到云端） */
  public async flush(fallbackDbPath?: string): Promise<void> {
    if (!this.enabled) return;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const target = this.pendingPath ?? fallbackDbPath ?? null;
    if (!target) return;
    this.pendingPath = null;
    await this.uploadNow(target).catch(() => undefined);
  }

  private async uploadNow(dbPath: string): Promise<void> {
    // 串行化：上一次还在传就把本次标记为待续，避免并发写同一份临时文件
    if (this.uploading) {
      this.pendingPath = dbPath;
      await this.uploading;
      if (this.pendingPath) {
        this.pendingPath = null;
        await this.uploadNow(dbPath);
      }
      return;
    }
    this.uploading = this.doUpload(dbPath).finally(() => {
      this.uploading = null;
    });
    await this.uploading;
  }

  private async doUpload(dbPath: string): Promise<void> {
    if (!this.client || !this.config) return;
    if (!fs.existsSync(dbPath)) return;

    const tmpPath = path.join(
      os.tmpdir(),
      `animals-chess-snapshot-${process.pid}-${Date.now()}.db`
    );
    try {
      fs.rmSync(tmpPath, { force: true });
      // VACUUM INTO 生成不含 WAL 未提交页的一致性副本
      const db = new DatabaseSync(dbPath);
      try {
        db.exec(`VACUUM INTO '${tmpPath.replace(/'/g, "''")}'`);
      } finally {
        db.close();
      }

      const body = fs.readFileSync(tmpPath);
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.config.bucket,
          Key: this.config.key,
          Body: body,
          ContentType: 'application/octet-stream',
        })
      );

      this.pendingPath = null;
      this.lastUploadAt = Date.now();
      this.failureCount = 0;
      console.log(`[snapshot] 已上传数据库快照 ${(body.byteLength / 1024).toFixed(1)} KB`);
    } catch (err) {
      this.failureCount += 1;
      console.error(
        `[snapshot] 上传失败（第 ${this.failureCount} 次）:`,
        err instanceof Error ? err.message : err
      );
      // 保留 pendingPath，下次变更或退出时会重试
      this.pendingPath = dbPath;
      throw err;
    } finally {
      fs.rmSync(tmpPath, { force: true });
    }
  }

  public get lastUploadTimestamp(): number {
    return this.lastUploadAt;
  }
}
