# EngineerOS

An engineering workspace prototype that brings coding, research, document, and presentation agents into one web application.

## Architecture

```text
React + Vite frontend
        |
Express API gateway
        |
        +-- Auth service
        +-- Agent service (LangGraph workflows and provider/tool adapters)
        +-- Chat service
        +-- Billing service
        |
MongoDB / Redis / Firebase configuration
        |
External model, search, storage, and payment integrations
```

The service boundaries are visible under `backend/services/`; the gateway and shared infrastructure are under `backend/gateway/` and `backend/shared/`. The frontend lives in `frontend/`. Integrations require credentials and service configuration; the architecture does not imply that every external integration is enabled in a local run.

## Technology

- React and Vite frontend
- Node.js and Express backend services
- LangGraph and LangChain agent workflows
- MongoDB, Redis, Firebase, Qdrant, and S3-compatible storage integrations

## Getting started

Review the root and service-level `.env.example` files before starting services. The repository includes a root `docker-compose.yml`; use it for the containerized setup. For separate development, install dependencies in `backend` and `frontend`, then use their package scripts. Backend tests are available with `npm test` from `backend`; the frontend has `npm run dev` and `npm run build`.

This is an evolving project. Configure secrets outside source control and verify each service's required environment before exposing it beyond a local development environment.
