.PHONY: setup build dev start stop restart status logs delete clean install

# ------------------------------------------------------------------
# 配置
# ------------------------------------------------------------------
NAME       := phaser-viewer
NODE_MIN   := 20.0.0
PORT       ?= 6172
PROJECTS   ?= $(PWD)
ARGS       := $(foreach proj,$(PROJECTS),-c $(proj))
SCRIPT     := npx tsx src/cli/index.ts dev $(ARGS)

# ------------------------------------------------------------------
# 一键初始化（全新环境）
# ------------------------------------------------------------------
setup: check-node install install-pm2 build
	@echo "✅ 初始化完成。运行 make start 启动服务。"

# ------------------------------------------------------------------
# 环境检查
# ------------------------------------------------------------------
check-node:
	@command -v node >/dev/null 2>&1 || { echo "❌ 未安装 Node.js，请安装 Node.js >= $(NODE_MIN)"; exit 1; }
	@NODE_VER=$$(node -v | sed 's/v//'); \
	 if [ "$$(printf '%s\n' $(NODE_MIN) "$$NODE_VER" | sort -V | head -1)" != "$(NODE_MIN)" ]; then \
	   echo "❌ Node.js 版本过低: $$NODE_VER (需要 >= $(NODE_MIN))"; exit 1; \
	 fi
	@echo "✓ Node.js $$(node -v)"

# ------------------------------------------------------------------
# 依赖安装
# ------------------------------------------------------------------
install:
	@if [ ! -d node_modules ]; then \
		echo "📦 安装 npm 依赖..."; \
		npm install; \
	else \
		echo "✓ node_modules 已存在"; \
	fi

install-pm2:
	@if ! command -v pm2 >/dev/null 2>&1; then \
		echo "📦 安装 PM2..."; \
		npm install -g pm2; \
	else \
		echo "✓ PM2 $$(pm2 -v)"; \
	fi

# ------------------------------------------------------------------
# 构建
# ------------------------------------------------------------------
build: install check-node
	@echo "🔨 编译 TypeScript..."
	@npx tsc
	@echo "✓ 构建完成 (dist/)"

# ------------------------------------------------------------------
# 开发模式（直接运行 tsx，无需 build）
# ------------------------------------------------------------------
dev:
	@echo "🚀 启动开发服务器..."
	npx tsx src/cli/index.ts dev $(ARGS) -p $(PORT)

# ------------------------------------------------------------------
# 生产模式（PM2 管理，使用编译产物）
# ------------------------------------------------------------------
prod-start: build
	pm2 start dist/cli/index.js --name $(NAME) -- dev $(ARGS) -p $(PORT)

# ------------------------------------------------------------------
# PM2 服务管理
# ------------------------------------------------------------------
start:
	@pm2 start "$(SCRIPT)" --name $(NAME)
	@echo "✓ 服务已启动: http://localhost:$(PORT)"

stop:
	@pm2 stop $(NAME) 2>/dev/null || echo "服务未在运行"

restart:
	@pm2 restart $(NAME) 2>/dev/null || { echo "服务未启动，执行 make start..."; pm2 start "$(SCRIPT)" --name $(NAME); }

status:
	@pm2 status $(NAME) 2>/dev/null || echo "服务未在运行"
	@curl -s -o /dev/null -w "\nHTTP %{http_code}\n" http://localhost:$(PORT)/ 2>/dev/null || echo "无法连接到 localhost:$(PORT)"

logs:
	pm2 logs $(NAME)

delete:
	@pm2 delete $(NAME) 2>/dev/null || echo "服务未注册"

# ------------------------------------------------------------------
# 常用组合
# ------------------------------------------------------------------
reload: install restart
	@echo "✓ 依赖已更新，服务已重启"

# ------------------------------------------------------------------
# 清理
# ------------------------------------------------------------------
clean:
	@rm -rf dist/
	@echo "✓ dist/ 已清理"

clean-all: clean
	@rm -rf node_modules/
	@echo "✓ node_modules 已清理"
