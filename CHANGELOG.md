# Change Log

All notable changes to the "Microservice-Csharp" extension will be documented in this file.

## [1.0.0] - 2026-08-20

### Added

- **Helper: Create Service** command
  - Interactive prompts for project template (Web API / Console / Worker), .NET version (from installed SDKs), database provider (PostgreSQL / SQL Server / In-Memory), app name, and singular/plural naming form.
  - Clean Architecture scaffolding with `Domain`, `Application`, and `Infrastructure` class libraries plus the main project.
  - Two architectural patterns:
    - **MediatR (CQRS Pattern)**: Feature-based `Get<Entity>Query` merged with a FluentValidation validator and handler in a single file, with XML summaries.
    - **Service-Repository Pattern**: `Controller -> Service -> Repository -> DbContext`.
  - EF Core `AppDbContext` under `Persistence/` with provider wiring, `appsettings.json` connection strings, and `Program.cs` wiring (`AddApplication`, `AddInfrastructure`).
  - Per-layer `ServiceExtension` registration (singular/plural aware).
  - Automatic cleanup of template artifacts (e.g., `WeatherForecast`).
  - Generated `.gitignore` covering `bin/`, `obj/`, test results, and code-coverage files.
  - Full XML documentation on generated code.
- **Helper: Create Exception Handler** command
  - Scaffolds a self-contained exception library (`BaseException`, `BadRequest`, `NotFound`, `Unauthorized`, `Forbidden`, `Conflict`, `TooManyRequests`, `OperationCanceled`), a `GlobalExceptionMiddleware`, `ErrorResponseDto`, `SnakeCaseJsonNamingPolicy`, and a `ServiceExtension` with `UseGlobalExceptionMiddleware()`.
  - User-specified library name (namespaces derived) and target .NET version.
- **Helper: Create Logging Handler** command
  - Scaffolds a Serilog-based logging library: `ICustomLogger<T>` contract (in `Contract`/`Contracts`), `CustomLogger<T>`, `AddCustomLogger()`, `UseSharedRequestLogging()`, `AddSharedLogging(serviceName)` configuration, and `RequestLoggingMiddleware`.
  - User-specified library name, .NET version (Serilog packages pinned to the framework major), and singular/plural naming form.
- **Helper: Add Project Reference** command
  - Lists all `.csproj` files in the workspace, lets you pick a source project and one or more target projects, and wires them up via `dotnet add reference`.
  - Skips references that already exist (resolves relative and absolute `<ProjectReference>` paths).
- **Icon**: Extension icon (128x128).