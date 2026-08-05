using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Models;

namespace OrderManagementApi.Services;

public interface IUserService
{
    Task<List<UserResponseDto>> GetAllUsersAsync();
    Task<UserResponseDto?> GetUserByIdAsync(int id);
    Task<UserResponseDto> CreateUserAsync(UserCreateDto createDto, int creatorId);
    Task<UserResponseDto> UpdateUserAsync(int id, UserUpdateDto updateDto);
    Task<bool> ToggleUserStatusAsync(int id, bool isActive);
    Task<bool> DeleteUserAsync(int id, int currentUserId, string? confirmPassword = null);
}

public class UserService : IUserService
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;

    public UserService(ApplicationDbContext context, IPasswordHasher passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    public async Task<List<UserResponseDto>> GetAllUsersAsync()
    {
        var users = await _context.Users
            .AsNoTracking()
            .Include(u => u.UserCompanies)
            .ThenInclude(uc => uc.Company)
            .OrderBy(u => u.Id)
            .ToListAsync();

        return users.Select(MapToResponseDto).ToList();
    }

    public async Task<UserResponseDto?> GetUserByIdAsync(int id)
    {
        var user = await _context.Users
            .AsNoTracking()
            .Include(u => u.UserCompanies)
            .ThenInclude(uc => uc.Company)
            .FirstOrDefaultAsync(u => u.Id == id);

        return user == null ? null : MapToResponseDto(user);
    }

    public async Task<UserResponseDto> CreateUserAsync(UserCreateDto createDto, int creatorId)
    {
        if (await _context.Users.AnyAsync(u => u.Email.ToLower() == createDto.Email.ToLower()))
        {
            throw new InvalidOperationException("El correo electrónico ya está registrado.");
        }

        if (createDto.Role == UserRole.Normal && (createDto.CompanyIds == null || !createDto.CompanyIds.Any()))
        {
            throw new InvalidOperationException("Un usuario normal debe tener obligatoriamente al menos una razón social asociada.");
        }

        if (createDto.Role == UserRole.Admin && createDto.CompanyIds != null && createDto.CompanyIds.Any())
        {
            throw new InvalidOperationException("Un usuario administrador no puede tener razones sociales asociadas.");
        }

        if (createDto.Role == UserRole.Normal)
        {
            var existingCompaniesCount = await _context.Companies
                .CountAsync(c => createDto.CompanyIds!.Contains(c.Id) && c.IsActive);
            if (existingCompaniesCount != createDto.CompanyIds!.Count)
            {
                throw new InvalidOperationException("Una o más empresas seleccionadas no existen o están inactivas.");
            }
        }

        var user = new User
        {
            FullName = createDto.FullName,
            Email = createDto.Email,
            PasswordHash = _passwordHasher.HashPassword(createDto.Password),
            Role = createDto.Role,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            CreatedById = creatorId
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        if (createDto.Role == UserRole.Normal)
        {
            foreach (var companyId in createDto.CompanyIds!)
            {
                _context.UserCompanies.Add(new UserCompany
                {
                    UserId = user.Id,
                    CompanyId = companyId
                });
            }
            await _context.SaveChangesAsync();
        }

        var createdUser = await _context.Users
            .Include(u => u.UserCompanies)
            .ThenInclude(uc => uc.Company)
            .FirstAsync(u => u.Id == user.Id);

        return MapToResponseDto(createdUser);
    }

    public async Task<UserResponseDto> UpdateUserAsync(int id, UserUpdateDto updateDto)
    {
        var user = await _context.Users
            .Include(u => u.UserCompanies)
            .FirstOrDefaultAsync(u => u.Id == id);

        if (user == null)
        {
            throw new KeyNotFoundException("Usuario no encontrado.");
        }

        if (user.Email.ToLower() != updateDto.Email.ToLower())
        {
            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == updateDto.Email.ToLower()))
            {
                throw new InvalidOperationException("El correo electrónico ya está registrado.");
            }
            user.Email = updateDto.Email;
        }

        if (updateDto.Role == UserRole.Normal && (updateDto.CompanyIds == null || !updateDto.CompanyIds.Any()))
        {
            throw new InvalidOperationException("Un usuario normal debe tener obligatoriamente al menos una razón social asociada.");
        }

        if (updateDto.Role == UserRole.Admin && updateDto.CompanyIds != null && updateDto.CompanyIds.Any())
        {
            throw new InvalidOperationException("Un usuario administrador no puede tener razones sociales asociadas.");
        }

        if (user.Role == UserRole.Admin && updateDto.Role != UserRole.Admin)
        {
            var adminCount = await _context.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive && u.Id != id);
            if (adminCount == 0)
            {
                throw new InvalidOperationException("No se puede cambiar el rol porque el sistema no puede quedarse sin administradores activos.");
            }
        }

        user.FullName = updateDto.FullName;
        user.Role = updateDto.Role;

        if (!string.IsNullOrWhiteSpace(updateDto.Password))
        {
            user.PasswordHash = _passwordHasher.HashPassword(updateDto.Password);
        }

        _context.UserCompanies.RemoveRange(user.UserCompanies);

        if (updateDto.Role == UserRole.Normal)
        {
            var existingCompaniesCount = await _context.Companies
                .CountAsync(c => updateDto.CompanyIds!.Contains(c.Id) && c.IsActive);
            if (existingCompaniesCount != updateDto.CompanyIds!.Count)
            {
                throw new InvalidOperationException("Una o más empresas seleccionadas no existen o están inactivas.");
            }

            foreach (var companyId in updateDto.CompanyIds!)
            {
                _context.UserCompanies.Add(new UserCompany
                {
                    UserId = user.Id,
                    CompanyId = companyId
                });
            }
        }

        await _context.SaveChangesAsync();

        var updatedUser = await _context.Users
            .Include(u => u.UserCompanies)
            .ThenInclude(uc => uc.Company)
            .FirstAsync(u => u.Id == user.Id);

        return MapToResponseDto(updatedUser);
    }

    public async Task<bool> ToggleUserStatusAsync(int id, bool isActive)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            return false;
        }

        if (!isActive && user.Role == UserRole.Admin)
        {
            var adminCount = await _context.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive && u.Id != id);
            if (adminCount == 0)
            {
                throw new InvalidOperationException("No se puede desactivar al último administrador del sistema.");
            }
        }

        user.IsActive = isActive;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteUserAsync(int id, int currentUserId, string? confirmPassword = null)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null)
        {
            throw new KeyNotFoundException("Usuario no encontrado.");
        }

        var currentUser = await _context.Users.FindAsync(currentUserId);
        if (currentUser == null)
        {
            throw new KeyNotFoundException("Usuario actual no encontrado.");
        }

        if (user.Role == UserRole.Admin && user.Id != currentUserId)
        {
            throw new InvalidOperationException("Un administrador no puede eliminar a otro administrador.");
        }

        if (user.Role == UserRole.Admin)
        {
            var adminCount = await _context.Users.CountAsync(u => u.Role == UserRole.Admin && u.IsActive && u.Id != id);
            if (adminCount == 0)
            {
                throw new InvalidOperationException("No se puede eliminar al último administrador del sistema.");
            }
        }

        if (user.Role == UserRole.Admin && user.Id == currentUserId)
        {
            if (string.IsNullOrWhiteSpace(confirmPassword) || !_passwordHasher.VerifyPassword(confirmPassword, currentUser.PasswordHash))
            {
                throw new InvalidOperationException("La autoeliminación requiere confirmación con contraseña válida.");
            }
        }

        var hasAssociatedRecords = await _context.Products.AnyAsync(p => p.CreatedById == id) ||
                                   await _context.Orders.AnyAsync(o => o.CreatedById == id) ||
                                   await _context.ProductHistories.AnyAsync(ph => ph.ChangedById == id) ||
                                   await _context.OrderHistories.AnyAsync(oh => oh.ChangedById == id);

        if (hasAssociatedRecords)
        {
            throw new InvalidOperationException("No se puede eliminar físicamente el usuario porque tiene registros históricos (órdenes, productos o cambios) asociados. Desactívelo en su lugar.");
        }

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return true;
    }

    private static UserResponseDto MapToResponseDto(User user)
    {
        return new UserResponseDto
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
        };
    }
}
