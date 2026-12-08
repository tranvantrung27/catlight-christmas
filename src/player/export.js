import { Renderer } from '../engine/renderer.js';
import { DURATION, sceneFrame } from './timeline.js';

export const FORMATS = { vertical: [1080, 1920], horizontal: [1920, 1080] };
const MIME_TYPES = ['video/mp4;codecs=avc1.420034', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

export async function recordScene({ format, options, onProgress, signal, duration = DURATION }) {
  const mimeType = MIME_TYPES.find(type => globalThis.MediaRecorder?.isTypeSupported(type));
  if (!mimeType || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('Trình duyệt này chưa hỗ trợ xuất video từ canvas.');
  }
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = FORMATS[format];
  const engine = new Renderer(canvas);
  let stream;
  try {
    engine.draw(sceneFrame(0, options), options);
    stream = canvas.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 24_000_000 });
    const chunks = [];
    let request;
    let started;
    let renderingError;
    const result = new Promise((resolve, reject) => {
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onerror = ({ error }) => reject(error);
      recorder.onstop = () => {
        if (renderingError) reject(renderingError);
        else if (signal?.aborted) reject(new DOMException('Đã hủy xuất video.', 'AbortError'));
        else if (!chunks.length) reject(new Error('Trình duyệt không ghi được khung hình.'));
        else resolve(new Blob(chunks, { type: recorder.mimeType }));
      };
    });
    let stopTimer;
    const frame = now => {
      if (recorder.state !== 'recording') return;
      started ??= now;
      const time = Math.min((now - started) / 1000, duration);
      try {
        if (engine.gl.isContextLost()) throw new Error('Ngữ cảnh WebGL bị gián đoạn trong khi xuất video.');
        engine.draw(sceneFrame(time, options), options);
        onProgress?.(time / duration);
      } catch (error) {
        renderingError = error;
        recorder.stop();
        return;
      }
      if (time < duration) request = requestAnimationFrame(frame);
      else stopTimer = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 100);
    };
    const abort = () => { if (recorder.state === 'recording') recorder.stop(); };
    const hidden = () => { if (document.hidden) abort(); };
    signal?.throwIfAborted();
    recorder.start(500);
    signal?.addEventListener('abort', abort, { once: true });
    const visibility = new AbortController();
    try {
      const unavailable = new Promise((_, reject) => {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            reject(new Error('Giữ tab mở ở tiền cảnh trong khi xuất video.'));
            hidden();
          }
        }, { signal: visibility.signal });
      });
      request = requestAnimationFrame(frame);
      return await Promise.race([result, unavailable]);
    } finally {
      cancelAnimationFrame(request);
      clearTimeout(stopTimer);
      signal?.removeEventListener('abort', abort);
      visibility.abort();
    }
  } finally {
    stream?.getTracks().forEach(track => track.stop());
    engine.dispose();
  }
}

export function saveVideo(blob, format) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'catlight-christmas-' + format + (blob.type.startsWith('video/mp4') ? '.mp4' : '.webm');
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
