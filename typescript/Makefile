SHELL := /bin/bash
all: help

######################################################################
# APP
init: ## install the dependencies
	bun install

clean: ## remove the installed dependencies
	rm -rf node_modules

######################################################################
# CHECKS
format: ## format src + tests
	bunx biome format --write src/ tests/

lint: ## apply safe biome fixes, then type-check src + tests
	bunx biome check --write src/ tests/
	bunx tsc --noEmit

test: ## run the tests, extra args with ARGS=...
	bun test $(ARGS)

test-cov: ## run the tests with coverage, text summary + lcov in coverage/
	bun test --coverage --coverage-reporter=text --coverage-reporter=lcov --coverage-dir=coverage $(ARGS)

test-mutation: ## mutation test src, surviving mutants = code no test guards, html report in reports/mutation/
	bunx stryker run

######################################################################
# HELP
help: ## print this help
	@awk '/^##+$$/ { \
		getline; \
		if ($$0 ~ /^# /) { \
			gsub(/^# /, ""); \
			printf "\n\033[1;34m%s\033[0m\n", $$0; \
		} \
	} \
	/^[a-zA-Z0-9_-]+:.*?## / { \
		split($$0, a, ":.*?## "); \
		printf "  \033[32m%-28s\033[0m %s\n", a[1], a[2]; \
	}' $(MAKEFILE_LIST)
