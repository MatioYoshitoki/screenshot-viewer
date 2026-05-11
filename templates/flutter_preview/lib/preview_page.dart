/// 预览页面 — 接收 postMessage 实时更新 widget props
///
/// 通信协议：
///   父页面 → Flutter: { type: 'updateProps', props: { key: value } }
///   Flutter → 父页面: { type: 'ready' } / { type: 'renderComplete', width, height }
library;

import 'dart:convert';
import 'dart:html' as html;
import 'package:flutter/material.dart';
import 'widget_registry.dart' as registry;

// ------------------------------------------------------------------
// PreviewConfig
// ------------------------------------------------------------------

class PreviewConfig {
  final String widgetName;
  final Map<String, dynamic> props;

  const PreviewConfig({required this.widgetName, required this.props});

  PreviewConfig copyWith({Map<String, dynamic>? props}) {
    return PreviewConfig(widgetName: widgetName, props: props ?? this.props);
  }
}

// ------------------------------------------------------------------
// PreviewHost — InheritedWidget + postMessage 通信
// ------------------------------------------------------------------

class PreviewHost extends StatefulWidget {
  final PreviewConfig config;
  final Widget child;

  const PreviewHost({super.key, required this.config, required this.child});

  static PreviewHostState of(BuildContext context) {
    return context.findAncestorStateOfType<PreviewHostState>()!;
  }

  @override
  State<PreviewHost> createState() => PreviewHostState();
}

class PreviewHostState extends State<PreviewHost> {
  late PreviewConfig _config;

  PreviewConfig get config => _config;

  @override
  void initState() {
    super.initState();
    _config = widget.config;
    _listenToParent();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _postToParent({'type': 'ready'});
    });
  }

  void updateProps(Map<String, dynamic> props) {
    setState(() {
      _config = _config.copyWith(props: props);
    });
  }

  void renderComplete({int? width, int? height}) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _postToParent({
        'type': 'renderComplete',
        'width': width ?? 0,
        'height': height ?? 0,
      });
    });
  }

  void _listenToParent() {
    html.window.onMessage.listen((html.MessageEvent event) {
      try {
        final data = jsonDecode(event.data as String) as Map<String, dynamic>;
        if (data['type'] == 'updateProps') {
          final props = Map<String, dynamic>.from(data['props'] as Map);
          updateProps(props);
        }
      } catch (_) {}
    });
  }

  void _postToParent(Map<String, dynamic> msg) {
    html.window.parent?.postMessage(jsonEncode(msg), '*');
  }

  @override
  Widget build(BuildContext context) {
    return widget.child;
  }
}

// ------------------------------------------------------------------
// PreviewPage — 查找 widget 并渲染
// ------------------------------------------------------------------

class PreviewPage extends StatelessWidget {
  const PreviewPage({super.key});

  @override
  Widget build(BuildContext context) {
    final host = PreviewHost.of(context);
    final config = host.config;

    final builder = registry.widgetRegistry[config.widgetName];

    if (builder == null) {
      return const Scaffold(
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.error_outline, size: 48, color: Colors.red),
              SizedBox(height: 16),
              Text('Widget not found', style: TextStyle(fontSize: 16, color: Colors.red)),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      body: Center(
        child: Container(
          padding: const EdgeInsets.all(24),
          color: const Color(0xFFF5F5F5),
          child: builder(config.props),
        ),
      ),
    );
  }
}
