/**
 * 房间内保活。
 *
 * 平台（Reverhost 免费版）对「1 小时无 HTTP 流量」的容器会休眠，休眠意味着进程退出，
 * 内存里的房间与牌局随之消失——这是唯一会让进行中对局丢失的场景（网络抖动不会，
 * 服务端 handleDisconnect 只把槽位标记为离线，joinRoom 支持同名归位）。
 *
 * 对局中的操作走的是 WebSocket，边缘是否把它算作「流量」平台并未说明；这里按「不算」
 * 处理，在房间内每 10 分钟打一次轻量 HTTP 请求，把空闲计时清零。
 */

const DEFAULT_INTERVAL_MS = 10 * 60 * 1000;

export function startRoomKeepAlive(intervalMs: number = DEFAULT_INTERVAL_MS): () => void {
  let stopped = false;

  const ping = () => {
    if (stopped) return;
    // 轻量、无副作用，不参与任何 UI 状态
    void fetch('/api/health', { cache: 'no-store' }).catch(() => undefined);
  };

  // 进房先打一次，避免刚好卡在休眠阈值边缘
  ping();
  const timer = window.setInterval(ping, intervalMs);

  return () => {
    stopped = true;
    window.clearInterval(timer);
  };
}
