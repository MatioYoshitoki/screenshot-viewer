.PHONY: start stop restart status logs delete

NAME := phaser-viewer
SCRIPT := npm run dev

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
