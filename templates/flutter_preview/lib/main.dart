/// Flutter Widget Preview Host — 入口
///
/// 解析 URL query 参数 `widget` 和 `props`，从 registry 中查找 widget
/// 并渲染到预览容器中。通过 postMessage 接收父页面的 props 更新。
library;

import 'dart:convert';
import 'dart:html' as html;
import 'package:flutter/material.dart';
import 'preview_page.dart';

void main() {
  runApp(const FlutterPreviewApp());
}

PreviewConfig _parseConfig() {
  final uri = Uri.parse(html.window.location.href);
  final widgetName = uri.queryParameters['widget'] ?? 'NoWidgetSelected';
  final propsJson = uri.queryParameters['props'] ?? '{}';

  Map<String, dynamic> props;
  try {
    final decoded = Uri.decodeComponent(propsJson);
    props = decoded.isNotEmpty
        ? Map<String, dynamic>.from(jsonDecode(decoded) as Map)
        : {};
  } catch (_) {
    props = {};
  }

  return PreviewConfig(widgetName: widgetName, props: props);
}

class FlutterPreviewApp extends StatelessWidget {
  const FlutterPreviewApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Flutter Preview',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(useMaterial3: true),
      home: PreviewHost(
        config: _parseConfig(),
        child: const PreviewPage(),
      ),
    );
  }
}
