import * as fs from 'fs';
import * as path from 'path';

async function writeCsFile(filePath: string, content: string): Promise<void> {
	const dir = path.dirname(filePath);
	await fs.promises.mkdir(dir, { recursive: true });
	await fs.promises.writeFile(filePath, content, 'utf8');
}

export async function generateExceptionHandlerLibrary(libDir: string, libName: string): Promise<void> {
	const dtoNs = `${libName}.Dto`;
	const helpersNs = `${libName}.Helpers`;
	const exceptionsNs = `${libName}.Exceptions`;
	const middlewareNs = `${libName}.Middleware`;
	const extensionNs = `${libName}.Extension`;

	// 1. .csproj
	const csprojPath = path.join(libDir, `${libName}.csproj`);
	const csprojContent = `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <RootNamespace>${libName}</RootNamespace>
    <OutputType>Library</OutputType>
  </PropertyGroup>

  <ItemGroup>
    <FrameworkReference Include="Microsoft.AspNetCore.App" />
  </ItemGroup>
</Project>
`;
	await writeCsFile(csprojPath, csprojContent);

	// 2. ErrorResponseDto.cs
	await writeCsFile(
		path.join(libDir, 'Dto', 'ErrorResponseDto.cs'),
		`namespace ${dtoNs};

/// <summary>
/// Represents an error response returned to the client when a request fails.
/// </summary>
public class ErrorResponseDto
{
    /// <summary>Gets or sets the error message describing the failure.</summary>
    public string Message { get; set; } = string.Empty;

    /// <summary>Gets or sets the HTTP status code associated with the error.</summary>
    public int StatusCode { get; set; }
}
`
	);

	// 3. SnakeCaseJsonNamingPolicy.cs
	await writeCsFile(
		path.join(libDir, 'Helpers', 'SnakeCaseJsonNamingPolicy.cs'),
		`using System.Text.Json;

namespace ${helpersNs};

/// <summary>
/// A <see cref="JsonNamingPolicy"/> that converts property names and dictionary keys to snake_case.
/// </summary>
public sealed class SnakeCaseJsonNamingPolicy : JsonNamingPolicy
{
    /// <summary>
    /// Converts the specified name to snake_case format.
    /// </summary>
    /// <param name="name">The name to convert.</param>
    /// <returns>The converted snake_case name.</returns>
    public override string ConvertName(string name)
    {
        if (string.IsNullOrEmpty(name))
        {
            return name;
        }

        return string.Concat(
            name.Select((c, i) =>
                i > 0 && char.IsUpper(c)
                    ? '_' + char.ToLowerInvariant(c).ToString()
                    : char.ToLowerInvariant(c).ToString()));
    }
}
`
	);

	// 4. BaseException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'BaseException.cs'),
		`namespace ${exceptionsNs};

/// <summary>
/// Base class for all custom exceptions across all microservices.
/// Each derived exception carries its own HTTP status code so the
/// exception handler never hard-codes status values itself.
/// </summary>
public abstract class BaseException : System.Exception
{
    /// <summary>
    /// Gets the HTTP status code to return when this exception is caught.
    /// </summary>
    /// <value>An integer representing the HTTP status code (e.g. 400, 404, 500).</value>
    public int StatusCode { get; }

    /// <summary>
    /// Initializes a new instance of the <see cref="BaseException"/> class with a specified message and status code.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    /// <param name="statusCode">The HTTP status code to return in the response.</param>
    protected BaseException(string message, int statusCode)
        : base(message)
    {
        StatusCode = statusCode;
    }
}
`
	);

	// 5. BadRequestException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'BadRequestException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when a request is invalid or malformed.
/// Returns HTTP 400 Bad Request.
/// </summary>
public class BadRequestException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="BadRequestException"/> class with a default message.
    /// </summary>
    public BadRequestException()
        : base("The request is invalid.", StatusCodes.Status400BadRequest) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="BadRequestException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public BadRequestException(string message)
        : base(message, StatusCodes.Status400BadRequest) { }
}
`
	);

	// 6. NotFoundException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'NotFoundException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when a requested resource cannot be found.
/// Returns HTTP 404 Not Found.
/// </summary>
public class NotFoundException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="NotFoundException"/> class with a default message.
    /// </summary>
    public NotFoundException()
        : base("The requested resource was not found.", StatusCodes.Status404NotFound) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="NotFoundException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public NotFoundException(string message)
        : base(message, StatusCodes.Status404NotFound) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="NotFoundException"/> class for a specific resource by name and key.
    /// </summary>
    /// <param name="name">The name of the resource type that was not found.</param>
    /// <param name="key">The key or identifier of the resource that was not found.</param>
    public NotFoundException(string name, object key)
        : base($"{name} with id '{key}' was not found.", StatusCodes.Status404NotFound) { }
}
`
	);

	// 7. UnauthorizedException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'UnauthorizedException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when a user is not authenticated.
/// Returns HTTP 401 Unauthorized.
/// </summary>
public class UnauthorizedException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="UnauthorizedException"/> class with a default message.
    /// </summary>
    public UnauthorizedException()
        : base("You are not authorized to perform this action.", StatusCodes.Status401Unauthorized)
    { }

    /// <summary>
    /// Initializes a new instance of the <see cref="UnauthorizedException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public UnauthorizedException(string message)
        : base(message, StatusCodes.Status401Unauthorized) { }
}
`
	);

	// 8. ForbiddenException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'ForbiddenException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when a user lacks permission to perform an action.
/// Returns HTTP 403 Forbidden.
/// </summary>
public class ForbiddenException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ForbiddenException"/> class with a default message.
    /// </summary>
    public ForbiddenException()
        : base("You do not have permission to perform this action.", StatusCodes.Status403Forbidden)
    { }

    /// <summary>
    /// Initializes a new instance of the <see cref="ForbiddenException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public ForbiddenException(string message)
        : base(message, StatusCodes.Status403Forbidden) { }
}
`
	);

	// 9. ConflictException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'ConflictException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when a request conflicts with the current state of a resource.
/// Returns HTTP 409 Conflict.
/// </summary>
public class ConflictException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ConflictException"/> class with a default message.
    /// </summary>
    public ConflictException()
        : base(
            "A conflict occurred with the current state of the resource.",
            StatusCodes.Status409Conflict
        ) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="ConflictException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public ConflictException(string message)
        : base(message, StatusCodes.Status409Conflict) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="ConflictException"/> class indicating a specific resource already exists.
    /// </summary>
    /// <param name="name">The name of the resource type that conflicts.</param>
    /// <param name="key">The key or identifier of the conflicting resource.</param>
    public ConflictException(string name, object key)
        : base($"{name} with '{key}' already exists.", StatusCodes.Status409Conflict) { }
}
`
	);

	// 10. TooManyRequestsException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'TooManyRequestsException.cs'),
		`namespace ${exceptionsNs};

/// <summary>
/// Thrown when a client has sent too many requests in a given time period (rate limiting).
/// Returns HTTP 429 Too Many Requests.
/// </summary>
public class TooManyRequestsException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TooManyRequestsException"/> class with a specified message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public TooManyRequestsException(string message)
        : base(message, 429) { }
}
`
	);

	// 11. OperationCanceledException.cs
	await writeCsFile(
		path.join(libDir, 'Exception', 'OperationCanceledException.cs'),
		`using Microsoft.AspNetCore.Http;

namespace ${exceptionsNs};

/// <summary>
/// Thrown when an operation is canceled (e.g. client disconnected or timeout).
/// Returns HTTP 503 Service Unavailable.
/// </summary>
public class OperationCanceledException : BaseException
{
    /// <summary>
    /// Initializes a new instance of the <see cref="OperationCanceledException"/> class with a default message.
    /// </summary>
    public OperationCanceledException()
        : base(
            "The operation was canceled due to a timeout or client disconnect.",
            StatusCodes.Status503ServiceUnavailable
        ) { }

    /// <summary>
    /// Initializes a new instance of the <see cref="OperationCanceledException"/> class with a custom message.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public OperationCanceledException(string message)
        : base(message, StatusCodes.Status503ServiceUnavailable) { }
}
`
	);

	// 12. GlobalExceptionMiddleware.cs
	await writeCsFile(
		path.join(libDir, 'Middleware', 'GlobalExceptionMiddleware.cs'),
		`using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using ${dtoNs};
using ${helpersNs};
using ${exceptionsNs};

namespace ${middlewareNs};

/// <summary>
/// Middleware that catches unhandled exceptions and maps them to structured JSON error responses.
/// Domain exceptions (<see cref="BaseException"/>) are returned with their specific HTTP status codes;
/// all other exceptions return a generic 500 Internal Server Error response.
/// </summary>
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = new SnakeCaseJsonNamingPolicy(),
    };

    /// <summary>
    /// Initializes a new instance of the <see cref="GlobalExceptionMiddleware"/> class.
    /// </summary>
    /// <param name="next">The next <see cref="RequestDelegate"/> in the request pipeline.</param>
    /// <param name="logger">The <see cref="ILogger{GlobalExceptionMiddleware}"/> instance used for logging exceptions.</param>
    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger
    )
    {
        _next = next;
        _logger = logger;
    }

    /// <summary>
    /// Invokes the middleware, wrapping the downstream pipeline in a try-catch to handle exceptions.
    /// </summary>
    /// <param name="context">The <see cref="HttpContext"/> for the current request.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (System.Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    /// <summary>
    /// Handles an exception by writing a structured JSON error response to the HTTP response.
    /// </summary>
    /// <param name="context">The <see cref="HttpContext"/> for the current request.</param>
    /// <param name="exception">The caught <see cref="Exception"/> to handle.</param>
    /// <returns>A <see cref="Task"/> representing the asynchronous operation.</returns>
    private async Task HandleExceptionAsync(HttpContext context, System.Exception exception)
    {
        context.Response.ContentType = "application/json";

        switch (exception)
        {
            case BaseException bex:
            {
                _logger.LogWarning(bex, "Domain exception: {Message}", bex.Message);

                context.Response.StatusCode = bex.StatusCode;
                var errorResponse = new ErrorResponseDto
                {
                    Message = bex.Message,
                    StatusCode = bex.StatusCode,
                };
                await context.Response.WriteAsync(
                    JsonSerializer.Serialize(errorResponse, JsonOptions)
                );
                break;
            }

            case KeyNotFoundException knf:
            {
                _logger.LogWarning(knf, "Resource not found: {Message}", knf.Message);

                context.Response.StatusCode = StatusCodes.Status404NotFound;
                var errorResponse = new ErrorResponseDto
                {
                    Message = knf.Message,
                    StatusCode = StatusCodes.Status404NotFound,
                };
                await context.Response.WriteAsync(
                    JsonSerializer.Serialize(errorResponse, JsonOptions)
                );
                break;
            }

            default:
            {
                _logger.LogError(exception, "Unhandled exception");

                context.Response.StatusCode = StatusCodes.Status500InternalServerError;
                var errorResponse = new ErrorResponseDto
                {
                    Message = "An unexpected error occurred.",
                    StatusCode = StatusCodes.Status500InternalServerError,
                };
                await context.Response.WriteAsync(
                    JsonSerializer.Serialize(errorResponse, JsonOptions)
                );
                break;
            }
        }
    }
}
`
	);

	// 13. ServiceExtension.cs
	await writeCsFile(
		path.join(libDir, 'Extension', 'ServiceExtension.cs'),
		`using Microsoft.AspNetCore.Builder;
using ${middlewareNs};

namespace ${extensionNs};

/// <summary>
/// Provides extension methods for registering exception handling middleware.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers the <see cref="GlobalExceptionMiddleware"/> in the HTTP request pipeline.
    /// </summary>
    /// <param name="app">The <see cref="IApplicationBuilder"/> instance.</param>
    /// <returns>The updated <see cref="IApplicationBuilder"/>.</returns>
    public static IApplicationBuilder UseGlobalExceptionMiddleware(this IApplicationBuilder app)
    {
        app.UseMiddleware<GlobalExceptionMiddleware>();
        return app;
    }
}
`
	);
}
