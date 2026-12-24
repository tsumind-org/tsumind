.PHONY: format lint ci e2e-up e2e-run e2e-down

format:
	npm run format

lint:
	npm run lint:fix

ci:
	npm ci --no-audit --no-fund
	npm run format:check
	npm run lint

e2e-down:
	docker compose down
