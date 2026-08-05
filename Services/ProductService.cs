using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Models;

namespace OrderManagementApi.Services;

public interface IProductService
{
    Task<List<ProductResponseDto>> GetAllProductsAsync(bool includeInactive = false);
    Task<ProductResponseDto?> GetProductByIdAsync(int id);
    Task<ProductResponseDto> CreateProductAsync(ProductCreateDto createDto, int userId);
    Task<ProductResponseDto> UpdateProductAsync(int id, ProductUpdateDto updateDto, int userId);
    Task<bool> DeleteProductAsync(int id, int userId);
    Task<List<ProductHistoryDto>> GetProductHistoryAsync(int productId);
}

public class ProductService : IProductService
{
    private readonly ApplicationDbContext _context;

    public ProductService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<ProductResponseDto>> GetAllProductsAsync(bool includeInactive = false)
    {
        var query = _context.Products.AsNoTracking().Include(p => p.Creator).AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(p => p.IsActive);
        }

        var list = await query
            .OrderBy(p => p.Name)
            .ToListAsync();

        return list.Select(MapToResponseDto).ToList();
    }

    public async Task<ProductResponseDto?> GetProductByIdAsync(int id)
    {
        var product = await _context.Products
            .AsNoTracking()
            .Include(p => p.Creator)
            .FirstOrDefaultAsync(p => p.Id == id);

        return product == null ? null : MapToResponseDto(product);
    }

    public async Task<ProductResponseDto> CreateProductAsync(ProductCreateDto createDto, int userId)
    {
        if (await _context.Products.AnyAsync(p => p.Code.ToLower() == createDto.Code.ToLower() && p.IsActive))
        {
            throw new InvalidOperationException("Ya existe un producto activo con ese código.");
        }

        var product = new Product
        {
            Type = createDto.Type,
            Code = createDto.Code,
            Name = createDto.Name,
            Unit = createDto.Unit,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            CreatedById = userId
        };

        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        var created = await _context.Products
            .Include(p => p.Creator)
            .FirstAsync(p => p.Id == product.Id);

        return MapToResponseDto(created);
    }

    public async Task<ProductResponseDto> UpdateProductAsync(int id, ProductUpdateDto updateDto, int userId)
    {
        var product = await _context.Products
            .Include(p => p.Creator)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product == null)
        {
            throw new KeyNotFoundException("Producto no encontrado.");
        }

        if (product.Code.ToLower() != updateDto.Code.ToLower())
        {
            if (await _context.Products.AnyAsync(p => p.Code.ToLower() == updateDto.Code.ToLower() && p.IsActive && p.Id != id))
            {
                throw new InvalidOperationException("Ya existe un producto activo con ese código.");
            }
        }

        var now = DateTime.UtcNow;

        if (product.Type != updateDto.Type)
        {
            _context.ProductHistories.Add(CreateHistoryEntry(id, "Tipo", product.Type, updateDto.Type, userId, now));
            product.Type = updateDto.Type;
        }

        if (product.Code != updateDto.Code)
        {
            _context.ProductHistories.Add(CreateHistoryEntry(id, "Código", product.Code, updateDto.Code, userId, now));
            product.Code = updateDto.Code;
        }

        if (product.Name != updateDto.Name)
        {
            _context.ProductHistories.Add(CreateHistoryEntry(id, "Nombre", product.Name, updateDto.Name, userId, now));
            product.Name = updateDto.Name;
        }

        if (product.Unit != updateDto.Unit)
        {
            _context.ProductHistories.Add(CreateHistoryEntry(id, "Unidad de Medida", product.Unit, updateDto.Unit, userId, now));
            product.Unit = updateDto.Unit;
        }

        await _context.SaveChangesAsync();
        return MapToResponseDto(product);
    }

    public async Task<bool> DeleteProductAsync(int id, int userId)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null)
        {
            return false;
        }

        if (product.IsActive)
        {
            var now = DateTime.UtcNow;
            _context.ProductHistories.Add(CreateHistoryEntry(id, "Activo", "True", "False", userId, now));
            product.IsActive = false;
            await _context.SaveChangesAsync();
        }

        return true;
    }

    public async Task<List<ProductHistoryDto>> GetProductHistoryAsync(int productId)
    {
        var history = await _context.ProductHistories
            .Include(ph => ph.Changer)
            .Where(ph => ph.ProductId == productId)
            .OrderByDescending(ph => ph.ChangedAt)
            .ToListAsync();

        return history.Select(ph => new ProductHistoryDto
        {
            Id = ph.Id,
            ProductId = ph.ProductId,
            ChangedField = ph.ChangedField,
            OldValue = ph.OldValue,
            NewValue = ph.NewValue,
            ChangedById = ph.ChangedById,
            ChangedByUsername = ph.Changer.FullName,
            ChangedAt = ph.ChangedAt
        }).ToList();
    }

    private static ProductResponseDto MapToResponseDto(Product p)
    {
        return new ProductResponseDto
        {
            Id = p.Id,
            Type = p.Type,
            Code = p.Code,
            Name = p.Name,
            Unit = p.Unit,
            IsActive = p.IsActive,
            CreatedAt = p.CreatedAt,
            CreatedById = p.CreatedById,
            CreatorName = p.Creator?.FullName ?? string.Empty
        };
    }

    private static ProductHistory CreateHistoryEntry(int productId, string field, string oldVal, string newVal, int userId, DateTime date)
    {
        return new ProductHistory
        {
            ProductId = productId,
            ChangedField = field,
            OldValue = oldVal,
            NewValue = newVal,
            ChangedById = userId,
            ChangedAt = date
        };
    }
}
