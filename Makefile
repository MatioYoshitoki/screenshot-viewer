.PHONY: start stop restart status logs delete

NAME := phaser-viewer
# 多项目：空格分隔的项目路径，默认当前目录
PROJECTS ?= $(PWD)
ARGS := $(foreach proj,$(PROJECTS),-c $(proj))
SCRIPT := npx tsx src/cli/index.ts dev $(ARGS)

start:
	pm2 start "$(SCRIPT)" --name $(NAME)

stop:
	pm2 stop $(NAME)

restart:
	pm2 restart $(NAME)

status:
	pm2 status $(NAME)

logs:
	pm2 logs $(NAME)

delete:
	pm2 delete $(NAME)
