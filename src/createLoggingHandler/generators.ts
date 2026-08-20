import * as fs from 'fs';
import * as path from 'path';
import { containerFolder } from '../createService/naming';

async function writeCsFile(filePath: string, content: string): Promise<void> {
	const dir = path.dirname(filePath);
	await fs.promises.mkdir(dir, { recursive: true });
	await fs.promises.writeFile(filePath, content, 'utf8');
}

export async function generateLoggingHandlerLibrary(
	libDir: string,
	libName: string,
	framework: string,
	isPlural: boolean
): Promise<void> {
	const major = framework.replace('net', '').split('.')[0];
	const serilogVersion = `${major}.*`;

	const contractFolder = containerFolder('Contract', isPlural);
	const serviceFolder = containerFolder('Service', isPlural);
	const extensionFolder = containerFolder('Extension', isPlural);

	const contractNs = `${libName}.${contractFolder}`;
	const servicesNs = `${libName}.${serviceFolder}`;
	const extensionsNs = `${libName}.${extensionFolder}`;
	const configNs = `${libName}.Configuration`;
	const middlewareNs = `${libName}.Middleware`;

	// 1. .csproj
	const csprojPath = path.join(libDir, `${libName}.csproj`);
	const csprojContent = `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>${framework}</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <RootNamespace>${libName}</RootNamespace>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
  </PropertyGroup>

  <ItemGroup>
    <FrameworkReference Include="Microsoft.AspNetCore.App" />
    <PackageReference Include="Serilog.AspNetCore" Version="${serilogVersion}" />
    <PackageReference Include="Serilog.Sinks.File" Version="${serilogVersion}" />
    <PackageReference Include="Serilog.Enrichers.Environment" Version="${serilogVersion}" />
    <PackageReference Include="Serilog.Enrichers.Thread" Version="${serilogVersion}" />
  </ItemGroup>
</Project>
`;
	await writeCsFile(csprojPath, csprojContent);

	// 2. Contract/ICustomLogger.cs
	await writeCsFile(
		path.join(libDir, contractFolder, 'ICustomLogger.cs'),
		`namespace ${contractNs};

/// <summary>Provides logging capabilities with structured log levels for a given type.</summary>
/// <typeparam name="T">The type whose name is used for the logger category.</typeparam>
public interface ICustomLogger<T>
{
    /// <summary>Logs an informational message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    void LogInfo(string message, params object?[]? args);

    /// <summary>Logs a warning message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    void LogWarning(string message, params object?[]? args);

    /// <summary>Logs an error message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    void LogError(string message, params object?[]? args);

    /// <summary>Logs a debug message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    void LogDebug(string message, params object?[]? args);
}
`
	);

	// 3. Service/CustomLogger.cs
	await writeCsFile(
		path.join(libDir, serviceFolder, 'CustomLogger.cs'),
		`using Microsoft.Extensions.Logging;
using ${contractNs};

namespace ${servicesNs};

/// <summary>Default implementation of <see cref="ICustomLogger{T}"/> that delegates to <see cref="ILogger{T}"/>.</summary>
/// <typeparam name="T">The type whose name is used for the logger category.</typeparam>
public class CustomLogger<T> : ICustomLogger<T>
{
    private readonly ILogger<T> _logger;

    /// <summary>Initializes a new instance of the <see cref="CustomLogger{T}"/> class.</summary>
    /// <param name="logger">The underlying <see cref="ILogger{T}"/> instance.</param>
    public CustomLogger(ILogger<T> logger)
    {
        _logger = logger;
    }

    /// <summary>Logs an informational message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    public void LogInfo(string message, params object?[]? args)
    {
        _logger.LogInformation(message, args);
    }

    /// <summary>Logs a warning message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    public void LogWarning(string message, params object?[]? args)
    {
        _logger.LogWarning(message, args);
    }

    /// <summary>Logs an error message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    public void LogError(string message, params object?[]? args)
    {
        _logger.LogError(message, args);
    }

    /// <summary>Logs a debug message.</summary>
    /// <param name="message">The message template.</param>
    /// <param name="args">Optional arguments for the message template.</param>
    public void LogDebug(string message, params object?[]? args)
    {
        _logger.LogDebug(message, args);
    }
}
`
	);

	// 4. Extension/ServiceCollectionExtensions.cs
	await writeCsFile(
		path.join(libDir, extensionFolder, 'ServiceCollectionExtensions.cs'),
		`using Microsoft.Extensions.DependencyInjection;
using ${contractNs};
using ${servicesNs};

namespace ${extensionsNs};

/// <summary>
/// Provides extension methods for registering custom logging services.
/// </summary>
public static class ServiceCollectionExtensions
{
    /// <summary>
    /// Registers <see cref="ICustomLogger{T}"/> with the service collection.
    /// </summary>
    /// <param name="services">The service collection.</param>
    /// <returns>The updated service collection.</returns>
    public static IServiceCollection AddCustomLogger(this IServiceCollection services)
    {
        services.AddScoped(typeof(ICustomLogger<>), typeof(CustomLogger<>));
        return services;
    }
}
`
	);

	// 5. Extension/ApplicationBuilderExtensions.cs
	await writeCsFile(
		path.join(libDir, extensionFolder, 'ApplicationBuilderExtensions.cs'),
		`using Microsoft.AspNetCore.Builder;
using ${middlewareNs};

namespace ${extensionsNs};

/// <summary>
/// Provides extension methods for <see cref="IApplicationBuilder"/> to register shared logging middleware.
/// </summary>
public static class ApplicationBuilderExtensions
{
    /// <summary>
    /// Adds the <see cref="RequestLoggingMiddleware"/> to the application's request pipeline
    /// to log incoming HTTP requests.
    /// </summary>
    /// <param name="app">The <see cref="IApplicationBuilder"/> to extend.</param>
    /// <returns>The <paramref name="app"/> instance for chaining.</returns>
    public static IApplicationBuilder UseSharedRequestLogging(this IApplicationBuilder app)
    {
        app.UseMiddleware<RequestLoggingMiddleware>();
        return app;
    }
}
`
	);

	// 6. Configuration/LoggingConfiguration.cs
	await writeCsFile(
		path.join(libDir, 'Configuration', 'LoggingConfiguration.cs'),
		`using Microsoft.AspNetCore.Builder;
using Serilog;
using Serilog.Events;

namespace ${configNs};

/// <summary>
/// Provides static extension methods for configuring shared Serilog logging across all services.
/// </summary>
public static class LoggingConfiguration
{
    /// <summary>
    /// Configures the application builder with shared Serilog logging, including console output,
    /// daily rolling file logging for warnings and above, and enrichment with machine name, thread ID,
    /// and the specified service name.
    /// </summary>
    /// <param name="builder">The <see cref="WebApplicationBuilder"/> to configure logging on.</param>
    /// <param name="serviceName">The name of the service, used for log enrichment and file naming.</param>
    /// <returns>The <paramref name="builder"/> instance for chaining.</returns>
    public static WebApplicationBuilder AddSharedLogging(
        this WebApplicationBuilder builder,
        string serviceName
    )
    {
        builder.Host.UseSerilog(
            (context, services, loggerConfig) =>
            {
                loggerConfig
                    .ReadFrom.Configuration(context.Configuration)
                    .Enrich.FromLogContext()
                    .Enrich.WithMachineName()
                    .Enrich.WithThreadId()
                    .Enrich.WithProperty("ServiceName", serviceName)
                    .WriteTo.Console(
                        outputTemplate: "[{Timestamp:HH:mm:ss} {Level:u3}] [{ServiceName}] [{SourceContext}] {Message:lj}{NewLine}{Exception}"
                    )
                    .WriteTo.File(
                        path: $"logs/{serviceName}-.log",
                        rollingInterval: RollingInterval.Day,
                        restrictedToMinimumLevel: LogEventLevel.Warning,
                        outputTemplate: "{Timestamp:yyyy-MM-dd HH:mm:ss.fff zzz} [{Level:u3}] [{ServiceName}] [{SourceContext}] {Message:lj}{NewLine}{Exception}"
                    );
            }
        );

        return builder;
    }
}
`
	);

	// 7. Middleware/RequestLoggingMiddleware.cs
	await writeCsFile(
		path.join(libDir, 'Middleware', 'RequestLoggingMiddleware.cs'),
		`using System.Diagnostics;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace ${middlewareNs};

/// <summary>
/// Middleware that logs incoming HTTP requests and their responses, including method, path,
/// status code, and elapsed time.
/// </summary>
/// <param name="next">The next <see cref="RequestDelegate"/> in the request pipeline.</param>
/// <param name="logger">The <see cref="ILogger{RequestLoggingMiddleware}"/> instance used to log request information.</param>
public class RequestLoggingMiddleware(
    RequestDelegate next,
    ILogger<RequestLoggingMiddleware> logger
)
{
    /// <summary>
    /// Invokes the middleware, timing the request pipeline execution and logging the result.
    /// </summary>
    /// <param name="context">The <see cref="HttpContext"/> for the current request.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    public async Task InvokeAsync(HttpContext context)
    {
        var stopwatch = Stopwatch.StartNew();

        try
        {
            await next(context);
        }
        finally
        {
            stopwatch.Stop();
            logger.LogInformation(
                "HTTP {Method} {Path} responded {StatusCode} in {ElapsedMs}ms",
                context.Request.Method,
                context.Request.Path,
                context.Response.StatusCode,
                stopwatch.ElapsedMilliseconds
            );
        }
    }
}
`
	);
}
