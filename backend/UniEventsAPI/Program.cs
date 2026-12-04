using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using UniEventsAPI.Configuration;
using UniEventsAPI.Data;
using UniEventsAPI.Middleware;
using UniEventsAPI.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHttpContextAccessor();                  // Uwera (E5, F2)
builder.Services.AddSingleton<DbTimingInterceptor>();       // Uwera (F2): measures database time
builder.Services.AddDbContext<ApiContext>((services, options) =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("UniEvents"))
        .AddInterceptors(services.GetRequiredService<DbTimingInterceptor>()));
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<EventService>();
builder.Services.AddScoped<RegistrationService>();
builder.Services.AddScoped<ActivityService>();     // Uwera (E5)
builder.Services.AddScoped<DashboardService>();    // Uwera (D1-D3)
builder.Services.AddSingleton<PosterStorage>();
builder.Services.AddControllers();

builder.AddJwtAuthentication();
builder.Services.AddAuthorization();
builder.Services.AddOpenApi(ApiSetup.ConfigureSwagger);

var app = builder.Build();

if (args is ["bootstrap-admin", var email])
{
    using var scope = app.Services.CreateScope();
    var accounts = scope.ServiceProvider.GetRequiredService<AccountService>();
    await accounts.BootstrapAdmin(email, CancellationToken.None);
    Console.WriteLine("Admin account activated.");
    return;
}

app.UseServerTiming();   // Uwera (F2): first, so it measures the whole request
app.UseExceptionHandler(ApiSetup.ErrorHandler);

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options => options.SwaggerEndpoint("/openapi/v1.json", "UniEvents API v1"));
}
else
{
    app.UseHsts();
}

app.UseHttpsRedirection();

// Serve uploaded posters at /posters/<file name>
var posterStorage = app.Services.GetRequiredService<PosterStorage>();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(posterStorage.Folder),
    RequestPath = "/posters",
    OnPrepareResponse = context =>
    {
        context.Context.Response.Headers.CacheControl = "public,max-age=604800";
        context.Context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    }
});

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.Run();

// Lets the automated tests (backend/UniEventsAPI.Tests) start the API in memory.
public partial class Program { }
