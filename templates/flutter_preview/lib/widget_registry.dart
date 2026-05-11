/// Widget Registry — 由 `ui-toolkit flutter:scan` 自动生成，请勿手动编辑。
///
/// 注册表将 widget 名称映射到 builder 函数：
///   builder(props) → Widget
///
/// 示例注册项：
/// ```dart
/// import 'package:my_game/ui/button.dart';
///
/// final widgetRegistry = <String, WidgetBuilder>{
///   'MyButton': (props) => MyButton(
///     label: props['label'] as String? ?? '',
///     onPressed: () {},
///   ),
/// };
/// ```

import 'package:flutter/material.dart';

typedef WidgetBuilder = Widget Function(Map<String, dynamic> props);

/// 占位示例 — 运行 `flutter:scan` 后将被覆盖。
final Map<String, WidgetBuilder> widgetRegistry = <String, WidgetBuilder>{
  'PlaceholderWidget': (props) => PlaceholderWidget(
        text: props['text'] as String? ?? 'No widget selected',
      ),
};

/// 默认占位 widget
class PlaceholderWidget extends StatelessWidget {
  final String text;
  const PlaceholderWidget({super.key, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: Text(
        text,
        style: const TextStyle(fontSize: 16, color: Colors.grey),
      ),
    );
  }
}
