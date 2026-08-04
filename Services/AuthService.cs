using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Models;

namespace OrderManagementApi.Services;

public interface IAuthService
{
    Task<LoginResult> LoginAsync(LoginDto loginDto);
}

public class LoginResult
{
    public bool Success { get; set; }
    public bool IsInactive { get; set; }
    public string? Token { get; set; }
    public UserResponseDto? User { get; set; }
    public string? ErrorMessage { get; set; }
}

public class AuthService : IAuthService
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthService(
        ApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    public async Task<LoginResult> LoginAsync(LoginDto loginDto)
    {
        var user = await _context.Users
            .Include(u => u.UserCompanies)
            .ThenInclude(uc => uc.Company)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == loginDto.Email.ToLower());

        if (user == null || !_passwordHasher.VerifyPassword(loginDto.Password, user.PasswordHash))
        {
            return new LoginResult
            {
                Success = false,
                ErrorMessage = "Credenciales incorrectas."
            };
        }

        if (!user.IsActive)
        {
            var adminContact = _configuration.GetValue<string>("AdminContactInfo") ?? "el administrador del sistema";
            return new LoginResult
            {
                Success = false,
                IsInactive = true,
                ErrorMessage = $"Cuenta inactiva. Por favor contacte al administrador: {adminContact}"
            };
        }

        var token = GenerateJwtToken(user);

        return new LoginResult
        {
            Success = true,
            Token = token,
            User = new UserResponseDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt,
                CreatedById = user.CreatedById,
                Companies = user.UserCompanies.Select(uc => new CompanyResponseDto
                {
                    Id = uc.Company.Id,
                    Name = uc.Company.Name,
                    IsActive = uc.Company.IsActive
                }).ToList()
            }
        };
    }

    private string GenerateJwtToken(User user)
    {
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secret = jwtSettings.GetValue<string>("Secret") ?? throw new InvalidOperationException("JWT Secret is not configured");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role.ToString().ToLower())
        };

        var token = new JwtSecurityToken(
            issuer: jwtSettings.GetValue<string>("Issuer"),
            audience: jwtSettings.GetValue<string>("Audience"),
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(jwtSettings.GetValue<int>("ExpiryInMinutes", 360)),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
