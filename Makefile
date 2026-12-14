SHELL := /bin/bash
all: help

######################################################################
# APP
init: ## install pre-commit + the dependencies of all languages
	@command -v pre-commit || { echo "pre-commit is missing, install it: https://pre-commit.com/#install"; exit 1; }
	pre-commit install
	$(MAKE) -C typescript init

format: ## format all languages
	$(MAKE) -C typescript format

lint: ## lint + type-check all languages
	$(MAKE) -C typescript lint

test: ## test all languages
	$(MAKE) -C typescript test

test-cov: ## test all languages with coverage
	$(MAKE) -C typescript test-cov

test-mutation: ## mutation test all languages
	$(MAKE) -C typescript test-mutation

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
