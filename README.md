# QCR - Service Metrics

This repository serves as the metrics service for the QCR website responsible for collecting and analyzing quantum computing research data. It includes a pre-configured setup with NestJS and essential operational tools and best practices highlighted in the QCR Development Guideline.

## Contacts

- Szabolcs Székely: Lead Developer

## Prerequisites

Ensure the following tools are installed in your local environment, as they are essential for development:

- [Docker](https://docker.com) - For running the services in a containerized environment. If devcontainer is used for development (recommended), no other dependencies are needed to be installed locally (more about devcontainers in [Devcontainers](#devcontainers)).

**Local development without devcontainer**\
If devcontainer is not used for development, the following packages have to be installed locally:

- [Node.js](https://nodejs.org/en) - Required for development, along with npm for package management (recommended v20.10).

**Additional dependencies**\
The following dependencies are optional and not needed for development:

- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli) - The Azure Command-Line Interface (CLI) is a cross-platform command-line tool to connect to Azure and execute administrative commands on Azure resources. It allows the execution of commands through a terminal using interactive command-line prompts or a script.

## How to Use

### Installing node dependencies (not needed if devcontainer is used)

First, install the necessary dependencies by running (not needed if devcontainer is used):

```bash
npm install
```

This command will install all dependencies defined in the package.json file under node_modules folder.

### Setting up docker compose

Use docker-compose to set up the following necessary container(s) automatically:

- PostgreSQL (used for the database)

You can start docker compose with the following command:

```bash
docker-compose -f docker/docker-compose.yml -p "qcr-service-metrics-db" up -d
```

### Initializing the database

After docker compose has been setup successfully, we can setup the database:

```bash
npm run prisma:generate   // Generates Prisma client types
npm run prisma:migrate    // Applies database migrations
```

### Starting the service

To start the service, use the following command:

```bash
npm start
```

This initiates the NestJS application using .env configuration file. If set up correctly, the service will start on port 3000 (e.g. [http://localhost:3000](http://localhost:3000)).

## Available Documentations

- API Documentation: [http://localhost:3000/api-docs](http://localhost:3000/api-docs)

## Development Workflow

### Devcontainers

Devcontainers are pre-configured development environments defined using Docker containers (see `.devcontainer/`). They ensure consistent tooling and dependencies across different development machines, enhancing collaboration and reproducibility. See [Developing inside a Container](https://code.visualstudio.com/docs/devcontainers/containers) for more information about devcontainers.

**To Start Devcontainers in VSCode:**

1. Install the [Remote - Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) for VSCode.
2. Open the project in VSCode.
3. Click on the green bottom-left corner of the VSCode window and select "Reopen in Container". This will build and start the devcontainer defined in `.devcontainer/devcontainer.json`.

**If new global dependencies are used, please track it by updating the Dockerfile (`.devcontainer/Dockerfile`).**

### Issue Tracking and Branch Management

For issue tracking and branch management, please use the following recommendations:

- For creating issues and tracking progress, use the project's [issue board](https://qcrepository.atlassian.net/jira/software/projects/QCR/boards/1).
- Direct pushes to the `develop` or `main` branches are restricted. Always use pull requests and assign at least on other reviewer.
- For simplicity and tracking, create branches directly from issues with the 'Create a branch' button.
- Prefix branch names according to their purpose with one of the following labels:
  - feat/[branch-name] for new features and functionalities
  - fix/[branch-name] for bugfixes
  - docs/[branch-name] for documentation
  - ci/[branch-name] for pipeline
  - test/[branch-name] for testing
  - task/[branch-name] for everything else

### Environment Secrets

To ensure secure management of environment-specific secrets, follow these practices:

- Local Development: Store local development-only secrets in .env files (e.g., database credentials, API tokens for local testing).
- Azure Key Vault: Store sensitive secrets intended for staging and production environments (e.g., API keys, production database credentials) securely in Azure Key Vault.

**Azure Key Vault is prioritized over .env.** Therefore, when using the same environment variable names in both .env and Azure Key Vault, the values from Azure Key Vault will override those in .env.

### CI/CD Pipelines

Three different pipelines are configured, triggered by the following actions:

- **Every Pull Request**: Triggers the pipeline stages: Lint, Test, and Build Docker Image.
- **Merging branch to `develop`**: Merging into the `develop` branch deploys the built image to Azure Container Registry (ACR) in the development environment.
- **Merging `develop` to `main`**: Merging `develop` into the `main` branch deploys the built image to Azure Container Registry (ACR) in the production environment.

**GitHub Actions Secrets**\
In order for the GitHub Actions workflows to work, configure the following secrets in `Settings / Secrets & variables / Actions`:

- **ACR_NAME_PROD**: Azure Container Registry name (production environment).
- **ACR_NAME_STAGING**: Azure Container Registry name (staging environment).
- **AZURE_CREDENTIALS_PROD**: Azure Entra credentials in the production environment (ideally for a technical user).
- **AZURE_CREDENTIALS_STAGING**: Azure Entra credentials in the staging environment (ideally for a technical user).
- **AKS_CLUSTER_NAME_PROD**: AKS cluster name (production environment).
- **AKS_CLUSTER_NAME_STAGING**: AKS cluster name (staging environment).
- **AKS_RESOURCE_GROUP_PROD**: Resource group name (production environment).
- **AKS_RESOURCE_GROUP_STAGING**: Resource group name (staging environment).
- **DATABASE_URL_PROD**: Database connection string (production environment)
- **DATABASE_URL_STAGING**: Database connection string (staging environment)
- **DOCKER_IMAGE_NAME**: Name of your docker image (e.g., qcr-service-metrics)
- **GHCR_PAT**: GitHub PAT token (used for storing Docker images in GitHub Packages)
- **GHCR_USERNAME**: GitHub username (used for storing Docker images in GitHub Packages)

### Docker Commands

To build and run Docker containers, use the following commands:

```bash
docker build -t qcr/qcr-service-metrics:latest -f ./docker/Dockerfile .
docker run -it -p 3000:3000 -d --restart=always --name qcr-service-metrics qcr/qcr-service-metrics:latest
```

Other useful commands:

```bash
# Logging in a running docker container
docker exec -it [CONTAINER ID] sh

# Checking the logs of a running docker container
docker logs [CONTAINER ID]

# Check for security issues
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image qcr/qcr-service-metrics:latest
```

### Push to Azure Container Registry

It can be useful sometimes to manually push an image to Azure ACR which can be done using the following commands. Make sure your account has the neccesary rights in Azure for pushing to ACR.

```bash
# Login to Azure ACR (needs to be done once)
az acr login --name qcracrscs

# Assuming the docker image has been built previously (see [Docker Commands](#docker-commands))
docker tag qcr/qcr-service-metrics:latest qcracrscs.azurecr.io/qcr-service-metrics:latest

# Push docker image to ACR
docker push qcracrscs.azurecr.io/qcr-service-metrics:latest
```

## Release Process

The release process is automated and triggered when merging the `develop` branch into the `main` branch. It pushes the Docker image to Azure ACR, built in the previous steps, with two separate tags:

- `:latest`: Triggers the linked webhooks and automatically deploys to the corresponding Web App.
- `:[version-number]`: For archiving purposes.\

In the second case, the version number is automatically fetched during the deployment stage from the `package.json` file. **Therefore, ensure the version number is up-to-date.**

## Best Practices

The following section outlines the best practices and conventions used in the project.

### Testing Locally First

Ensure all tests pass locally and run linting tools before pushing changes:

```bash
npm run lint  // Checks for eslint and prettier related errors
npm run build  // Builds the application
npm run typecheck  // Checks TypeScript types
```

### Naming Conventions

Follow these naming conventions in the project:

- **Packages, folders, and files**: Use kebab-case (e.g., `metrics-service.ts`)
- **Constants and enums**: Use UPPER_SNAKE_CASE (e.g., `SCRAPER_INTERVAL`)
- **Functions, parameters, variables**: Use lowerCamelCase (e.g., `analyzeResearchData(paperData: object)`)
- **Classes**: Use UpperCamelCase (e.g., `MetricsAnalyzer`)
- **Booleans**: Prefix with `is` or `has` (e.g., `hasAnalyzed`, `isPending`)