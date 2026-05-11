import { createSignal, onMount, onCleanup, createEffect, Show } from 'solid-js';

interface Props {
  widgetName: string;
  props: Record<string, unknown>;
  flutterHostUrl?: string;
}

const PHONE_W = 390;
const PHONE_H = 844;

export function FlutterPreview(props: Props) {
  const [ready, setReady] = createSignal(false);
  let iframeRef: HTMLIFrameElement | undefined;

  const hostUrl = () => props.flutterHostUrl ?? '/flutter_preview/';
  const src = () => {
    const propsJson = encodeURIComponent(JSON.stringify(props.props));
    return `${hostUrl()}?widget=${encodeURIComponent(props.widgetName)}&props=${propsJson}`;
  };

  const sendPropsUpdate = () => {
    if (!ready() || !iframeRef?.contentWindow) return;
    iframeRef.contentWindow.postMessage(
      JSON.stringify({ type: 'updateProps', props: props.props }),
      '*'
    );
  };

  onMount(() => {
    const handler = (event: MessageEvent) => {
      let data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch { /* ignore */ }
      }
      if (data?.type === 'ready') {
        setReady(true);
      }
    };
    window.addEventListener('message', handler);
    onCleanup(() => window.removeEventListener('message', handler));
  });

  createEffect(() => {
    JSON.stringify(props.props);
    if (ready()) {
      sendPropsUpdate();
    }
  });

  return (
    <div style={{
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'center',
      height: '100%',
      padding: '24px',
      background: '#e8e8e8',
      'border-radius': '8px',
    }}>
      <div style={{
        width: `${PHONE_W}px`,
        height: `${PHONE_H}px`,
        'border-radius': '24px',
        overflow: 'hidden',
        'box-shadow': '0 8px 40px rgba(0,0,0,0.25), 0 2px 8px rgba(0,0,0,0.15)',
        border: '4px solid #222',
        position: 'relative',
        background: '#fff',
        'max-height': 'calc(100vh - 320px)',
      }}>
        <iframe
          ref={iframeRef}
          src={src()}
          style={{
            width: `${PHONE_W}px`,
            height: `${PHONE_H}px`,
            border: 'none',
            display: ready() ? 'block' : 'none',
            transform: 'scale(1)',
            'transform-origin': 'top left',
          }}
          title={`Flutter: ${props.widgetName}`}
        />
        <Show when={!ready()}>
          <div style={{
            display: 'flex',
            'align-items': 'center',
            'justify-content': 'center',
            height: '100%',
            color: '#999',
            'font-size': '14px',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: '#fafafa',
          }}>
            Loading Flutter preview...
          </div>
        </Show>
      </div>
    </div>
  );
}
