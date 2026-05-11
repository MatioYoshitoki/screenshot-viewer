/// Widget Scanner — 扫描 Flutter 项目中的 widget 类，输出 JSON。
///
/// 用法：
///   dart run tools/widget_scanner.dart --target lib/
///
/// 输出 JSON 到 stdout：
/// [
///   {
///     "name": "MyButton",
///     "filePath": "lib/ui/button.dart",
///     "category": "UI",
///     "parameters": [
///       { "name": "label", "type": "String", "defaultValue": "''"},
///       { "name": "onPressed", "type": "VoidCallback", "defaultValue": null }
///     ]
///   }
/// ]

import 'dart:convert';
import 'dart:io';

void main(List<String> args) {
  final targetIndex = args.indexOf('--target');
  if (targetIndex == -1 || targetIndex + 1 >= args.length) {
    stderr.writeln('Usage: dart run tools/widget_scanner.dart --target <directory>');
    exit(1);
  }

  final targetDir = Directory(args[targetIndex + 1]);
  if (!targetDir.existsSync()) {
    stderr.writeln('Directory not found: ${targetDir.path}');
    exit(1);
  }

  final widgets = <Map<String, dynamic>>[];
  final dartFiles = targetDir
      .listSync(recursive: true)
      .whereType<File>()
      .where((f) => f.path.endsWith('.dart') && !f.path.contains('.g.dart') && !f.path.contains('.freezed.dart'));

  for (final file in dartFiles) {
    final content = file.readAsStringSync();
    final fileWidgets = _extractWidgets(content, file.path, targetDir.path);
    widgets.addAll(fileWidgets);
  }

  stdout.writeln(jsonEncode(widgets));
}

List<Map<String, dynamic>> _extractWidgets(String source, String filePath, String targetRoot) {
  final widgets = <Map<String, dynamic>>[];

  // 匹配 class 声明：class XxxWidget extends StatelessWidget / StatefulWidget
  final classPattern = RegExp(
    r'class\s+(\w+)\s+extends\s+(StatelessWidget|StatefulWidget)',
    multiLine: true,
  );

  for (final match in classPattern.allMatches(source)) {
    final className = match.group(1)!;
    final startOffset = match.end;

    // 在类声明之后找到第一个 const 构造函数
    // 匹配：const ClassName({...}); 或 ClassName({...});
    final constrPattern = RegExp(
      r'(?:const\s+)?' + RegExp.escape(className) + r'\s*\(([^)]*)\)\s*;',
    );

    final classSlice = source.substring(startOffset, source.length);
    final constrMatch = constrPattern.firstMatch(classSlice);

    final parameters = <Map<String, dynamic>>[];

    if (constrMatch != null) {
      final paramsStr = constrMatch.group(1)!;
      parameters.addAll(_parseParameters(paramsStr));
    }

    // 推断 category：根据文件路径中 lib/ 之后的第一个目录
    final relativePath = filePath.startsWith(targetRoot)
        ? filePath.substring(targetRoot.length).replaceAll('\\', '/')
        : filePath;
    final parts = relativePath.split('/');
    final category = parts.length > 2 ? parts[1]! : 'General';

    widgets.add({
      'name': className,
      'filePath': relativePath.startsWith('/') ? relativePath.substring(1) : relativePath,
      'category': category,
      'parameters': parameters,
    });
  }

  return widgets;
}

List<Map<String, dynamic>> _parseParameters(String paramsStr) {
  final params = <Map<String, dynamic>>[];

  // 分割参数（注意：泛型、函数类型可能包含逗号）
  final paramList = _splitParams(paramsStr);

  for (final param in paramList) {
    final trimmed = param.trim();
    if (trimmed.isEmpty || trimmed == 'super.key' || trimmed.startsWith('super.')) continue;

    // 匹配：this.paramName / required this.paramName / Type paramName = defaultValue
    final thisMatch = RegExp(r'(?:required\s+)?this\.(\w+)').firstMatch(trimmed);
    if (thisMatch != null) {
      final name = thisMatch.group(1)!;
      final isRequired = trimmed.contains('required');
      final defaultValue = _extractDefaultValue(trimmed);
      params.add({
        'name': name,
        'type': _inferType(name),
        'defaultValue': defaultValue,
        'required': isRequired,
      });
      continue;
    }

    // 匹配：Type paramName = defaultValue
    final namedMatch = RegExp(
      r'(\w+(?:<[^>]+>)?(?:\s*\??)?)\s+(\w+)\s*(?:=\s*(.+))?',
    ).firstMatch(trimmed);

    if (namedMatch != null) {
      params.add({
        'name': namedMatch.group(2)!,
        'type': namedMatch.group(1)!,
        'defaultValue': namedMatch.group(3)?.trim(),
        'required': false,
      });
    }
  }

  return params;
}

List<String> _splitParams(String str) {
  final result = <String>[];
  var depth = 0;
  var current = StringBuffer();

  for (var i = 0; i < str.length; i++) {
    final ch = str[i];
    if (ch == '<' || ch == '(' || ch == '{' || ch == '[') depth++;
    if (ch == '>' || ch == ')' || ch == '}' || ch == ']') depth--;

    if (ch == ',' && depth == 0) {
      result.add(current.toString());
      current = StringBuffer();
    } else {
      current.write(ch);
    }
  }

  if (current.isNotEmpty) result.add(current.toString());
  return result;
}

String? _extractDefaultValue(String param) {
  final eqIndex = param.indexOf('=');
  if (eqIndex == -1) return null;
  return param.substring(eqIndex + 1).trim();
}

String _inferType(String paramName) {
  // 根据参数名推断常见类型
  if (paramName.startsWith('is') || paramName.startsWith('has') || paramName.startsWith('show')) return 'bool';
  if (paramName.endsWith('Color') || paramName.endsWith('color')) return 'Color';
  if (paramName == 'onPressed' || paramName.startsWith('on')) return 'VoidCallback';
  if (paramName == 'child' || paramName == 'children') return 'Widget';
  if (paramName.endsWith('Count') || paramName.endsWith('Index') || paramName.endsWith('Size')) return 'int';
  return 'String';
}
