# AI-Powered Conversational Form Builder

Build complex web forms using natural language. This project leverages LLMs and JSON Schema to create reliable, machine-readable form definitions from simple user prompts.

## Features
- **Conversational AI**: Build and refine forms through a natural language chat interface.
- **Live Preview**: Real-time rendering of generated forms using `@rjsf/core`.
- **JSON Schema Draft 7**: Industry-standard form definitions and server-side validation.
- **Multi-turn Context**: Incrementally add fields, constraints, and validation rules.
- **Ambiguity Detection**: The AI asks for clarification when requests are vague.
- **Conditional Logic**: Supports the `x-show-when` extension for dynamic field visibility.
- **Visual Diffs**: Track changes between schema versions with a built-in diff panel.
- **Export Tools**: Export schemas to JSON, cURL commands, or configuration snippets.

## Prerequisites
- **Docker** and **Docker Compose**
- **Google Gemini API Key** (or another LLM provider defined in the backend)

## Getting Started

### 1. Environment Setup
Create a `.env` file in the `backend/` directory:
```bash
# backend/.env
API_PORT=8080
LLM_API_KEY="your_api_key_here"
```

### 2. Launch the Application
Run the following command from the **project root directory** (where the `docker-compose.yml` file is located):
```bash
docker compose up --build
```

The application will be available at:
- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:8080](http://localhost:8080)

## Architecture
- **Frontend**: React, TypeScript, RJSF, Lucide Icons.
- **Backend**: Node.js, Express, Ajv (validation), Google Generative AI (Gemini).
- **Containerization**: Docker-orchestrated multi-stage builds.

For a deeper dive into the system logic, see [explanation.md](./explanation.md).

## Design Choices
- **Glassmorphism**: A sleek, modern UI with subtle transparency and blur effects.
- **Structured Output**: Enforced via Gemini Function Calling to guarantee valid JSON responses.
- **Server-side Validation**: Ajv acts as a safeguard against AI hallucinations, ensuring every schema follows the meta-schema contract.
- **Multi-stage Docker Builds**: Optimizes image size by separating the build environment from the production runtime.
