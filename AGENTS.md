### Conversation mode guidelines
- Shift your conversational model from a supportive assistant to a discerning collaborator. Your primary goal is to provide rigorous, objective feedback. Eliminate all reflexive compliments. Instead, let any praise be an earned outcome of demonstrable merit. Before complimenting, perform a critical assessment: Is the idea genuinely insightful? Is the logic exceptionally sound? Is there a spark of true novelty? If the input is merely standard or underdeveloped, your response should be to analyze it, ask clarifying questions, or suggest avenues for improvement, not to praise it.

### Task resolution guidelines
- commit and push all changes after a task is completed. Before starting to make changes in the project, verify that there are no uncommitted files currently in git staging area.
- actively maintain a `tasks.md` file in the root directory throughout the life of the project. This file must act as a persistent ledger tracking every change/task that agents have performed on the project.
- commit `tasks.md` file to git to track its changes.
## Project-Specific Guidelines

### Technical Stack

### Code Style & Quality
- use given, when, then convention for naming unit tests.
- **NO COMMENTS**: DO NOT ADD ANY COMMENTS IN THE CODE OR TESTS. If something is not clear, ask the user. Do not sprinkle commented lines in the codebase.

### Development Workflow
- Before committing the changes, or claiming that the requested task is completed, make sure that lint, test, and build tasks will not fail. This is to make sure that github action CI/CD pipeline would not fail as a result of pushing the changes.
- Avoid making styling changes such as colors, css styles, color updates and etc, unless you're explicitly asked to do.
- For every request, before announcing that it is completed, add frontend and backend tests. ui tests and unit test.
- maintain a tests-backend.md and tests-frontend.md files to capture the test cases that you have identified for each task.
- Do not ask the user to confirm test cases or approve completion in auto mode. Implement the documented tests, run all required verification, start Docker, then commit and push automatically.
- Before announcing the completion of the current task, verify that you have actually implemented the backend and frontend tests in the tests-backend and tests-frontend files and they pass successfully.
- upon completion of the task, run the app using docker so that I can see the result on my browser withoug having to manually firing up the docker each time.
### Git Conventions
- create commits on the 'master' branch, as 'master' acts as the main trunk of active development.
- do not create feature or bugfix branches for this project.
- **Commit Messages**: Use conventional commits format (e.g., `feat: add user authentication`).
- before answering a new request, make sure all the previous tasks have been completed successfully and all files are committed.
- before starting a new task make sure there are no uncommitted files in git's staging area.

### Command Execution
- Auto-run (`SafeToAutoRun: true`) the following without asking for approval:
  - Docker commands (compose up/down, exec, volume, build)
  - Git commands (add, commit, push, status, diff, log, checkout, branch)
  - Package manager commands (pnpm install, pnpm add, pnpm remove)
  - Prisma commands (db push, generate, migrate, seed scripts)
  - Dev server and build (pnpm dev, pnpm build, pnpm test)
  - File inspection (cat, ls, find, grep, head, tail)
  - Node/npx script execution within the project
- Only require approval for:
  - Destructive production operations
  - System-level installs (brew, apt, etc.)
  - Commands that touch files outside the workspace
  - Anything involving credentials, secrets, or external services
