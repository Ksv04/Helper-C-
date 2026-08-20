import * as fs from 'fs';
import * as path from 'path';
import { containerFolder, toNamespace } from './naming';
import type { DatabaseKind } from './types';

async function writeCsFile(filePath: string, content: string): Promise<void> {
	await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
	await fs.promises.writeFile(filePath, content, 'utf8');
}

export async function writeDomainFiles(domainDir: string, appName: string, entityName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const entityFolder = containerFolder('Entity', isPlural);
	const dtoFolder = containerFolder('DTO', isPlural);

	await writeCsFile(
		path.join(domainDir, entityFolder, entityName, `${entityName}.cs`),
		`namespace ${ns}.Domain.${entityFolder};

/// <summary>
/// Represents a ${entityName} entity.
/// </summary>
public class ${entityName}
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}
`
	);

	await writeCsFile(
		path.join(domainDir, dtoFolder, `${entityName}Dto.cs`),
		`namespace ${ns}.Domain.${dtoFolder};

/// <summary>
/// Represents a ${entityName} data transfer object.
/// </summary>
public class ${entityName}Dto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
}
`
	);
}

export async function writeCqrsFeatures(applicationDir: string, appName: string, entityName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const dtoFolder = containerFolder('DTO', isPlural);
	const featureFolder = containerFolder('Feature', isPlural);
	const featureNs = `${ns}.Application.${featureFolder}.${entityName}`;
	const featuresRoot = path.join(applicationDir, featureFolder, entityName);

	const getQuery = `Get${entityName}Query`;
	const getValidator = `Get${entityName}QueryValidator`;
	const getHandler = `Get${entityName}QueryHandler`;

	await writeCsFile(
		path.join(featuresRoot, 'Get', getQuery, `${getQuery}.cs`),
		`using FluentValidation;
using MediatR;
using ${ns}.Domain.${dtoFolder};

namespace ${featureNs}.Get.${getQuery};

/// <summary>
/// Query to retrieve the list of ${entityName}.
/// </summary>
public sealed record ${getQuery} : IRequest<IEnumerable<${entityName}Dto>>;

/// <summary>
/// Validates the <see cref="${getQuery}"/> request.
/// </summary>
public sealed class ${getValidator} : AbstractValidator<${getQuery}>
{
    public ${getValidator}()
    {
        // RuleFor(x => x.Prop).NotEmpty();
    }
}

/// <summary>
/// Handles the <see cref="${getQuery}"/> request.
/// </summary>
public sealed class ${getHandler} : IRequestHandler<${getQuery}, IEnumerable<${entityName}Dto>>
{
    /// <summary>
    /// Handles the request and returns the list of ${entityName}Dto.
    /// </summary>
    /// <param name="request">The <see cref="${getQuery}"/> request.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The list of ${entityName}Dto.</returns>
    public Task<IEnumerable<${entityName}Dto>> Handle(${getQuery} request, CancellationToken cancellationToken)
    {
        return Task.FromResult<IEnumerable<${entityName}Dto>>(new[] { new ${entityName}Dto { Id = 1, Name = "Sample" } });
    }
}
`
	);
}

export async function writeDomainServiceExtensions(domainDir: string, appName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const extensionFolder = containerFolder('Extension', isPlural);
	await writeCsFile(
		path.join(domainDir, extensionFolder, 'ServiceExtension.cs'),
		`using Microsoft.Extensions.DependencyInjection;

namespace ${ns}.Domain.${extensionFolder};

/// <summary>
/// Provides extension methods for registering the Domain layer services.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers the Domain layer services.
    /// </summary>
    /// <param name="services">The <see cref="IServiceCollection"/> to add services to.</param>
    /// <returns>The updated <see cref="IServiceCollection"/>.</returns>
    public static IServiceCollection AddDomain(this IServiceCollection services)
    {
        return services;
    }
}
`
	);
}

export async function writeApplicationServiceExtensions(applicationDir: string, appName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const extensionFolder = containerFolder('Extension', isPlural);
	await writeCsFile(
		path.join(applicationDir, extensionFolder, 'ServiceExtension.cs'),
		`using FluentValidation;
using MediatR;
using Microsoft.Extensions.DependencyInjection;

namespace ${ns}.Application.${extensionFolder};

/// <summary>
/// Provides extension methods for registering the Application layer services.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers the Application layer services, including MediatR handlers and FluentValidation validators.
    /// </summary>
    /// <param name="services">The <see cref="IServiceCollection"/> to add services to.</param>
    /// <returns>The updated <see cref="IServiceCollection"/>.</returns>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(ServiceExtension).Assembly);
        services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(ServiceExtension).Assembly));
        return services;
    }
}
`
	);
}

export async function writeDbContext(infrastructureDir: string, appName: string, entityName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const entityFolder = containerFolder('Entity', isPlural);
	await writeCsFile(
		path.join(infrastructureDir, 'Persistence', 'AppDbContext.cs'),
		`using ${ns}.Domain.${entityFolder};
using Microsoft.EntityFrameworkCore;

namespace ${ns}.Infrastructure.Persistence;

/// <summary>
/// The application database context.
/// </summary>
public class AppDbContext : DbContext
{
    /// <summary>
    /// Initializes a new instance of the <see cref="AppDbContext"/> class.
    /// </summary>
    /// <param name="options">The database context options.</param>
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    /// <summary>
    /// Gets or sets the ${entityName} set.
    /// </summary>
    public DbSet<${entityName}> ${entityName} { get; set; }
}
`
	);
}

export async function writeInfrastructureServiceExtensions(
	infrastructureDir: string,
	appName: string,
	entityName: string,
	isPlural: boolean,
	database: DatabaseKind
): Promise<void> {
	const ns = toNamespace(appName);
	const entityFolder = containerFolder('Entity', isPlural);
	const extensionFolder = containerFolder('Extension', isPlural);
	const dbContextNs = `${ns}.Infrastructure.Persistence`;
	const useMethod = database === 'postgres' ? 'UseNpgsql' : database === 'sqlserver' ? 'UseSqlServer' : 'UseInMemoryDatabase';
	const optionsLine = `options.${useMethod}(configuration.GetConnectionString("DefaultConnection")!)`;

	await writeCsFile(
		path.join(infrastructureDir, extensionFolder, 'ServiceExtension.cs'),
		`using ${dbContextNs};
using ${ns}.Domain.${entityFolder};
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ${ns}.Infrastructure.${extensionFolder};

/// <summary>
/// Provides extension methods for registering the Infrastructure layer services.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers the Infrastructure layer services, including the <see cref="AppDbContext"/>.
    /// </summary>
    /// <param name="services">The <see cref="IServiceCollection"/> to add services to.</param>
    /// <param name="configuration">The application configuration.</param>
    /// <returns>The updated <see cref="IServiceCollection"/>.</returns>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<AppDbContext>(options => ${optionsLine});
        return services;
    }
}
`
	);
}

function getConnectionString(appName: string, database: DatabaseKind): string {
	switch (database) {
		case 'postgres':
			return `Host=localhost;Port=5432;Database=${appName}Db;Username=postgres;Password=postgres`;
		case 'sqlserver':
			return `Server=localhost;Database=${appName}Db;Trusted_Connection=True;TrustServerCertificate=True`;
		case 'inmemory':
			return `${appName}Db`;
	}
}

export async function writeAppSettings(mainProjectDir: string, appName: string, database: DatabaseKind): Promise<void> {
	const settingsPath = path.join(mainProjectDir, 'appsettings.json');
	let content = await fs.promises.readFile(settingsPath, 'utf8');

	const connectionString = getConnectionString(appName, database);
	const block = `  "ConnectionStrings": {\n    "DefaultConnection": "${connectionString}"\n  },`;
	if (!content.includes('"ConnectionStrings"')) {
		content = content.replace('{\n', `{\n${block}\n`);
	}

	await fs.promises.writeFile(settingsPath, content, 'utf8');
}

export async function writeCqrsController(mainProjectDir: string, appName: string, entityName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const dtoFolder = containerFolder('DTO', isPlural);
	const controllerFolder = containerFolder('Controller', isPlural);
	const featureFolder = containerFolder('Feature', isPlural);
	const featureNs = `${ns}.Application.${featureFolder}.${entityName}`;
	const getQuery = `Get${entityName}Query`;

	const content = `using MediatR;
using Microsoft.AspNetCore.Mvc;
using ${ns}.Domain.${dtoFolder};
using ${featureNs}.Get.${getQuery};

namespace ${ns}.API.${controllerFolder};

/// <summary>
/// Handles HTTP requests for ${entityName}.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class ${entityName}Controller : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>
    /// Initializes a new instance of the <see cref="${entityName}Controller"/> class.
    /// </summary>
    /// <param name="sender">The MediatR sender.</param>
    public ${entityName}Controller(ISender sender)
    {
        _sender = sender;
    }

    /// <summary>
    /// Retrieves the list of ${entityName}.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The list of ${entityName}Dto.</returns>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<${entityName}Dto>>> GetList(CancellationToken cancellationToken)
    {
        return Ok(await _sender.Send(new ${getQuery}(), cancellationToken));
    }
}
`;
	await writeCsFile(path.join(mainProjectDir, controllerFolder, `${entityName}Controller.cs`), content);
}

export async function wireProgramCs(mainProjectDir: string, appName: string, isPlural: boolean): Promise<void> {
	const programPath = path.join(mainProjectDir, 'Program.cs');
	let content = await fs.promises.readFile(programPath, 'utf8');

	const ns = toNamespace(appName);
	const extensionFolder = containerFolder('Extension', isPlural);
	const usings = [`using ${ns}.Application.${extensionFolder};`, `using ${ns}.Infrastructure.${extensionFolder};`];
	for (const usingLine of usings) {
		if (!content.includes(usingLine)) {
			content = `${usingLine}\n${content}`;
		}
	}

	if (!content.includes('builder.Services.AddApplication();')) {
		content = content.replace(
			'builder.Services.AddControllers();',
			'builder.Services.AddControllers();\nbuilder.Services.AddApplication();\nbuilder.Services.AddInfrastructure(builder.Configuration);'
		);
	}

	await fs.promises.writeFile(programPath, content, 'utf8');
}

export async function writeGitIgnore(rootDir: string): Promise<void> {
	const content = `# .NET
bin/
obj/
*.user
*.suo
.vs/
.vscode/

# Test results
TestResults/
[Tt]est[Rr]esult*/

# Code coverage
coverage/
coverage.*
*.coverage
*.coveragexml
*.coveragex
lcov.info
*.lcov
`;
	await fs.promises.writeFile(path.join(rootDir, '.gitignore'), content, 'utf8');
}

export async function writeServiceRepoDomain(domainDir: string, appName: string, entityName: string, isPlural: boolean): Promise<void> {
	const ns = toNamespace(appName);
	const repoFolder = containerFolder('Repository', isPlural);
	const entityFolder = containerFolder('Entity', isPlural);
	const repoNs = `${ns}.Domain.${repoFolder}`;

	await writeCsFile(
		path.join(domainDir, repoFolder, entityName, `I${entityName}Repository.cs`),
		`using ${ns}.Domain.${entityFolder};

namespace ${repoNs};

/// <summary>
/// Repository interface for ${entityName}.
/// </summary>
public interface I${entityName}Repository
{
    /// <summary>
    /// Retrieves all ${entityName} records.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A collection of ${entityName}.</returns>
    Task<IEnumerable<${entityName}>> GetAllAsync(CancellationToken cancellationToken = default);
}
`
	);
}

export async function writeServiceRepoApplication(
	applicationDir: string,
	appName: string,
	entityName: string,
	isPlural: boolean
): Promise<void> {
	const ns = toNamespace(appName);
	const serviceFolder = containerFolder('Service', isPlural);
	const repoFolder = containerFolder('Repository', isPlural);
	const dtoFolder = containerFolder('DTO', isPlural);
	const serviceNs = `${ns}.Application.${serviceFolder}`;
	const repoNs = `${ns}.Domain.${repoFolder}`;

	await writeCsFile(
		path.join(applicationDir, serviceFolder, entityName, `I${entityName}Service.cs`),
		`using ${ns}.Domain.${dtoFolder};

namespace ${serviceNs};

/// <summary>
/// Service interface for ${entityName}.
/// </summary>
public interface I${entityName}Service
{
    /// <summary>
    /// Retrieves the list of ${entityName} DTOs.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A collection of ${entityName}Dto.</returns>
    Task<IEnumerable<${entityName}Dto>> GetListAsync(CancellationToken cancellationToken = default);
}
`
	);

	await writeCsFile(
		path.join(applicationDir, serviceFolder, entityName, `${entityName}Service.cs`),
		`using ${ns}.Domain.${dtoFolder};
using ${repoNs};

namespace ${serviceNs};

/// <summary>
/// Service implementation for ${entityName}.
/// </summary>
public class ${entityName}Service : I${entityName}Service
{
    private readonly I${entityName}Repository _repository;

    /// <summary>
    /// Initializes a new instance of the <see cref="${entityName}Service"/> class.
    /// </summary>
    /// <param name="repository">The ${entityName} repository.</param>
    public ${entityName}Service(I${entityName}Repository repository)
    {
        _repository = repository;
    }

    /// <summary>
    /// Retrieves the list of ${entityName} DTOs.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A collection of ${entityName}Dto.</returns>
    public async Task<IEnumerable<${entityName}Dto>> GetListAsync(CancellationToken cancellationToken = default)
    {
        var items = await _repository.GetAllAsync(cancellationToken);
        return items.Select(x => new ${entityName}Dto { Id = x.Id, Name = x.Name });
    }
}
`
	);

	const extensionFolder = containerFolder('Extension', isPlural);
	await writeCsFile(
		path.join(applicationDir, extensionFolder, 'ServiceExtension.cs'),
		`using Microsoft.Extensions.DependencyInjection;
using ${serviceNs};

namespace ${ns}.Application.${extensionFolder};

/// <summary>
/// Provides extension methods for registering Application layer services.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers Application layer services.
    /// </summary>
    /// <param name="services">The service collection.</param>
    /// <returns>The updated service collection.</returns>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<I${entityName}Service, ${entityName}Service>();
        return services;
    }
}
`
	);
}

export async function writeServiceRepoInfrastructure(
	infrastructureDir: string,
	appName: string,
	entityName: string,
	isPlural: boolean,
	database: DatabaseKind
): Promise<void> {
	const ns = toNamespace(appName);
	const repoFolder = containerFolder('Repository', isPlural);
	const entityFolder = containerFolder('Entity', isPlural);
	const extensionFolder = containerFolder('Extension', isPlural);
	const dbContextNs = `${ns}.Infrastructure.Persistence`;
	const repoNs = `${ns}.Infrastructure.${repoFolder}`;
	const domainRepoNs = `${ns}.Domain.${repoFolder}`;
	const useMethod = database === 'postgres' ? 'UseNpgsql' : database === 'sqlserver' ? 'UseSqlServer' : 'UseInMemoryDatabase';
	const optionsLine = `options.${useMethod}(configuration.GetConnectionString("DefaultConnection")!)`;

	await writeCsFile(
		path.join(infrastructureDir, repoFolder, entityName, `${entityName}Repository.cs`),
		`using ${ns}.Domain.${entityFolder};
using ${domainRepoNs};
using ${dbContextNs};
using Microsoft.EntityFrameworkCore;

namespace ${repoNs};

/// <summary>
/// Repository implementation for ${entityName}.
/// </summary>
public class ${entityName}Repository : I${entityName}Repository
{
    private readonly AppDbContext _context;

    /// <summary>
    /// Initializes a new instance of the <see cref="${entityName}Repository"/> class.
    /// </summary>
    /// <param name="context">The database context.</param>
    public ${entityName}Repository(AppDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Retrieves all ${entityName} records asynchronously.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A collection of ${entityName}.</returns>
    public async Task<IEnumerable<${entityName}>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        return await _context.${entityName}.ToListAsync(cancellationToken);
    }
}
`
	);

	await writeCsFile(
		path.join(infrastructureDir, extensionFolder, 'ServiceExtension.cs'),
		`using ${dbContextNs};
using ${domainRepoNs};
using ${repoNs};
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ${ns}.Infrastructure.${extensionFolder};

/// <summary>
/// Provides extension methods for registering Infrastructure layer services.
/// </summary>
public static class ServiceExtension
{
    /// <summary>
    /// Registers Infrastructure layer services and repositories.
    /// </summary>
    /// <param name="services">The service collection.</param>
    /// <param name="configuration">The configuration.</param>
    /// <returns>The updated service collection.</returns>
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<AppDbContext>(options => ${optionsLine});
        services.AddScoped<I${entityName}Repository, ${entityName}Repository>();
        return services;
    }
}
`
	);
}

export async function writeServiceRepoController(
	mainProjectDir: string,
	appName: string,
	entityName: string,
	isPlural: boolean
): Promise<void> {
	const ns = toNamespace(appName);
	const dtoFolder = containerFolder('DTO', isPlural);
	const controllerFolder = containerFolder('Controller', isPlural);
	const serviceFolder = containerFolder('Service', isPlural);
	const serviceNs = `${ns}.Application.${serviceFolder}`;

	const content = `using Microsoft.AspNetCore.Mvc;
using ${ns}.Domain.${dtoFolder};
using ${serviceNs};

namespace ${ns}.API.${controllerFolder};

/// <summary>
/// Handles HTTP requests for ${entityName}.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class ${entityName}Controller : ControllerBase
{
    private readonly I${entityName}Service _service;

    /// <summary>
    /// Initializes a new instance of the <see cref="${entityName}Controller"/> class.
    /// </summary>
    /// <param name="service">The ${entityName} service.</param>
    public ${entityName}Controller(I${entityName}Service service)
    {
        _service = service;
    }

    /// <summary>
    /// Retrieves the list of ${entityName}.
    /// </summary>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>The list of ${entityName}Dto.</returns>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<${entityName}Dto>>> GetList(CancellationToken cancellationToken)
    {
        return Ok(await _service.GetListAsync(cancellationToken));
    }
}
`;
	await writeCsFile(path.join(mainProjectDir, controllerFolder, `${entityName}Controller.cs`), content);
}