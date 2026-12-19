import { onBeforeUnmount, ref } from 'vue';
import { roomSocketUrl } from '@/api';

interface RoomSocketHandlers {
  onOpen?: () => void;
  onWsReady?: () => void;
  onTreeChange?: () => void;
  onDiffReceived?: (diff: string) => void;
  onNewRenderResp?: (hasNewer: boolean, timestamp : number) => void;
  onNewLogResp?: (hasNewer: boolean) => void;
}

/** WebSocket connection to a project room. */
export function useRoomSocket(handlers: RoomSocketHandlers = {}) {
  const connected = ref(false);
  let socket: WebSocket | null = null;

  const disconnect = () => {
    if (socket) {
      socket.close();
      socket = null;
    }
  };

  const connect = (projectId: number) => {
    disconnect();

    const ws = new WebSocket(roomSocketUrl(projectId));
    socket = ws;

    ws.onopen = () => {
      connected.value = true;
      handlers.onOpen?.();
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        if(msg.action === 'ws_connected') handlers.onWsReady?.();
        if (msg.action === 'tree') handlers.onTreeChange?.();
        if (msg.action === 'diff') handlers.onDiffReceived?.(String(msg.patch ?? ''));
        if (msg.action === 'new_render') handlers.onNewRenderResp?.(Boolean(msg.has_newer ?? false), Number(msg.timestamp ?? '0'));
        if (msg.action === 'new_log') handlers.onNewLogResp?.(Boolean(msg.has_newer ?? false));
      } catch {
        // Ignore non-JSON frames
      }
    };

    const markClosed = () => {
      if (socket === ws) connected.value = false;
    };
    ws.onclose = markClosed;
    ws.onerror = markClosed;
  };

  const send = (message: unknown) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  };

  onBeforeUnmount(disconnect);

  return { connected, connect, disconnect, send };
}
