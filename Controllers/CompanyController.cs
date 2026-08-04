using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Models;

namespace OrderManagementApi.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CompanyController : BaseApiController
{
    private readonly ApplicationDbContext _context;

    public CompanyController(ApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Obtiene todas las empresas. Los admins ven todas; los usuarios normales solo ven las suyas.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] bool includeInactive = false)
    {
        IQueryable<Company> query;

        if (CurrentUserRole == "admin")
        {
            query = _context.Companies.AsQueryable();
            if (!includeInactive)
            {
                query = query.Where(c => c.IsActive);
            }
        }
        else
        {
            // Usuario normal: solo sus empresas asociadas
            var userCompanyIds = await _context.UserCompanies
                .Where(uc => uc.UserId == CurrentUserId)
                .Select(uc => uc.CompanyId)
                .ToListAsync();

            query = _context.Companies.Where(c => userCompanyIds.Contains(c.Id));
        }

        var companies = await query
            .OrderBy(c => c.Name)
            .Select(c => new CompanyResponseDto
            {
                Id = c.Id,
                Name = c.Name,
                IsActive = c.IsActive,
                CreatedAt = c.CreatedAt
            })
            .ToListAsync();

        return Ok(companies);
    }

    /// <summary>
    /// Obtiene una empresa por ID.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var company = await _context.Companies.FindAsync(id);
        if (company == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }

        // Usuarios normales solo pueden ver sus propias empresas
        if (CurrentUserRole != "admin")
        {
            var isAssociated = await _context.UserCompanies
                .AnyAsync(uc => uc.UserId == CurrentUserId && uc.CompanyId == id);
            if (!isAssociated)
            {
                return Forbid();
            }
        }

        return Ok(new CompanyResponseDto
        {
            Id = company.Id,
            Name = company.Name,
            IsActive = company.IsActive,
            CreatedAt = company.CreatedAt
        });
    }

    /// <summary>
    /// Crea una nueva empresa. Solo admins.
    /// </summary>
    [Authorize(Roles = "admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CompanyCreateDto createDto)
    {
        if (await _context.Companies.AnyAsync(c => c.Name.ToLower() == createDto.Name.ToLower()))
        {
            return BadRequest(new { message = "Ya existe una empresa con ese nombre." });
        }

        var company = new Company
        {
            Name = createDto.Name,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _context.Companies.Add(company);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = company.Id }, new CompanyResponseDto
        {
            Id = company.Id,
            Name = company.Name,
            IsActive = company.IsActive,
            CreatedAt = company.CreatedAt
        });
    }

    /// <summary>
    /// Actualiza el nombre de una empresa. Solo admins.
    /// </summary>
    [Authorize(Roles = "admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CompanyCreateDto updateDto)
    {
        var company = await _context.Companies.FindAsync(id);
        if (company == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }

        if (company.Name.ToLower() != updateDto.Name.ToLower())
        {
            if (await _context.Companies.AnyAsync(c => c.Name.ToLower() == updateDto.Name.ToLower() && c.Id != id))
            {
                return BadRequest(new { message = "Ya existe una empresa con ese nombre." });
            }
            company.Name = updateDto.Name;
        }

        await _context.SaveChangesAsync();

        return Ok(new CompanyResponseDto
        {
            Id = company.Id,
            Name = company.Name,
            IsActive = company.IsActive,
            CreatedAt = company.CreatedAt
        });
    }

    /// <summary>
    /// Activa o desactiva una empresa. Solo admins.
    /// </summary>
    [Authorize(Roles = "admin")]
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> ToggleStatus(int id, [FromQuery] bool isActive)
    {
        var company = await _context.Companies.FindAsync(id);
        if (company == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }

        company.IsActive = isActive;
        await _context.SaveChangesAsync();

        return Ok(new { message = $"Empresa {(isActive ? "activada" : "desactivada")} correctamente." });
    }

    /// <summary>
    /// Elimina físicamente una empresa, solo si no tiene órdenes o usuarios asociados. Solo admins.
    /// </summary>
    [Authorize(Roles = "admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var company = await _context.Companies.FindAsync(id);
        if (company == null)
        {
            return NotFound(new { message = "Empresa no encontrada." });
        }

        var hasOrders = await _context.Orders.AnyAsync(o => o.CompanyId == id);
        if (hasOrders)
        {
            return BadRequest(new { message = "No se puede eliminar la empresa porque tiene órdenes asociadas. Desactívela en su lugar." });
        }

        var hasUsers = await _context.UserCompanies.AnyAsync(uc => uc.CompanyId == id);
        if (hasUsers)
        {
            return BadRequest(new { message = "No se puede eliminar la empresa porque tiene usuarios asociados. Desasócielos primero o desactívela." });
        }

        _context.Companies.Remove(company);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Empresa eliminada correctamente." });
    }
}
