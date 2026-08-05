using Microsoft.EntityFrameworkCore;
using OrderManagementApi.Data;
using OrderManagementApi.Dtos;
using OrderManagementApi.Models;

namespace OrderManagementApi.Services;

public interface IOrderService
{
    Task<List<OrderResponseDto>> GetOrdersAsync(int? userId, string? role, int? companyId, bool? isClosed, string? searchId);
    Task<OrderResponseDto?> GetOrderByIdAsync(int id, int userId, string role);
    Task<List<OrderResponseDto>> CreateOrdersAsync(OrderCreateDto createDto, int userId);
    Task<OrderResponseDto> UpdateOrderAsync(int id, OrderUpdateDto updateDto, int userId);
    Task<List<OrderHistoryDto>> GetOrderHistoryAsync(int orderId, int userId, string role);
}

public class OrderService : IOrderService
{
    private readonly ApplicationDbContext _context;

    public OrderService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<OrderResponseDto>> GetOrdersAsync(
        int? userId,
        string? role,
        int? companyId,
        bool? isClosed,
        string? searchId)
    {
        var query = _context.Orders
            .AsNoTracking()
            .Include(o => o.Company)
            .Include(o => o.Creator)
            .Include(o => o.OrderItems)
            .ThenInclude(oi => oi.Product)
            .AsQueryable();

        if (role == UserRole.Normal.ToString().ToLower() && userId.HasValue)
        {
            var userCompanyIds = await _context.UserCompanies
                .AsNoTracking()
                .Where(uc => uc.UserId == userId.Value)
                .Select(uc => uc.CompanyId)
                .ToListAsync();

            query = query.Where(o => userCompanyIds.Contains(o.CompanyId));
        }

        if (companyId.HasValue)
        {
            query = query.Where(o => o.CompanyId == companyId.Value);
        }

        if (isClosed.HasValue)
        {
            var cutoffDate = DateTime.UtcNow.AddDays(-5);
            if (isClosed.Value)
            {
                query = query.Where(o => o.CreatedAt < cutoffDate);
            }
            else
            {
                query = query.Where(o => o.CreatedAt >= cutoffDate);
            }
        }

        if (!string.IsNullOrWhiteSpace(searchId))
        {
            if (int.TryParse(searchId, out int parsedId))
            {
                query = query.Where(o => o.Id == parsedId);
            }
            else
            {
                return new List<OrderResponseDto>();
            }
        }

        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(MapToResponseDto).ToList();
    }

    public async Task<OrderResponseDto?> GetOrderByIdAsync(int id, int userId, string role)
    {
        var order = await _context.Orders
            .AsNoTracking()
            .Include(o => o.Company)
            .Include(o => o.Creator)
            .Include(o => o.OrderItems)
            .ThenInclude(oi => oi.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null)
        {
            return null;
        }

        if (role == UserRole.Normal.ToString().ToLower())
        {
            var isAssociated = await _context.UserCompanies
                .AnyAsync(uc => uc.UserId == userId && uc.CompanyId == order.CompanyId);
            if (!isAssociated)
            {
                throw new UnauthorizedAccessException("No tiene acceso a las órdenes de esta empresa.");
            }
        }

        return MapToResponseDto(order);
    }

    public async Task<List<OrderResponseDto>> CreateOrdersAsync(OrderCreateDto createDto, int userId)
    {
        var user = await _context.Users
            .Include(u => u.UserCompanies)
            .FirstOrDefaultAsync(u => u.Id == userId);

        if (user == null)
        {
            throw new KeyNotFoundException("Usuario no encontrado.");
        }

        var userCompanyIds = user.UserCompanies.Select(uc => uc.CompanyId).ToList();

        foreach (var cid in createDto.CompanyIds)
        {
            if (user.Role == UserRole.Normal && !userCompanyIds.Contains(cid))
            {
                throw new InvalidOperationException($"La empresa con ID {cid} no está asociada al usuario.");
            }
            var comp = await _context.Companies.FindAsync(cid);
            if (comp == null || !comp.IsActive)
            {
                throw new InvalidOperationException($"La empresa con ID {cid} no existe o está inactiva.");
            }
        }

        var productIds = createDto.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _context.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        foreach (var item in createDto.Items)
        {
            if (!products.TryGetValue(item.ProductId, out var product) || !product.IsActive)
            {
                throw new InvalidOperationException($"El producto con ID {item.ProductId} no existe o está inactivo.");
            }
        }

        var generatedOrders = new List<Order>();

        foreach (var companyId in createDto.CompanyIds)
        {
            var order = new Order
            {
                CompanyId = companyId,
                CreatedById = userId,
                CreatedAt = DateTime.UtcNow
            };

            _context.Orders.Add(order);
            await _context.SaveChangesAsync();

            foreach (var item in createDto.Items)
            {
                _context.OrderItems.Add(new OrderItem
                {
                    OrderId = order.Id,
                    ProductId = item.ProductId,
                    Quantity = item.Quantity
                });
            }

            await _context.SaveChangesAsync();
            generatedOrders.Add(order);
        }

        var ids = generatedOrders.Select(o => o.Id).ToList();
        var resultList = await _context.Orders
            .Include(o => o.Company)
            .Include(o => o.Creator)
            .Include(o => o.OrderItems)
            .ThenInclude(oi => oi.Product)
            .Where(o => ids.Contains(o.Id))
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return resultList.Select(MapToResponseDto).ToList();
    }

    public async Task<OrderResponseDto> UpdateOrderAsync(int id, OrderUpdateDto updateDto, int userId)
    {
        var order = await _context.Orders
            .Include(o => o.Company)
            .Include(o => o.Creator)
            .Include(o => o.OrderItems)
            .ThenInclude(oi => oi.Product)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order == null)
        {
            throw new KeyNotFoundException("Orden no encontrada.");
        }

        if (order.IsClosed)
        {
            throw new InvalidOperationException("La orden está cerrada. No se permite la edición pasados los 5 días de su creación.");
        }

        var now = DateTime.UtcNow;

        var productIds = updateDto.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _context.Products
            .Where(p => productIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        foreach (var item in updateDto.Items)
        {
            if (!products.TryGetValue(item.ProductId, out var product) || !product.IsActive)
            {
                throw new InvalidOperationException($"El producto con ID {item.ProductId} no existe o está inactivo.");
            }
        }

        var oldItemsDict = order.OrderItems.ToDictionary(oi => oi.ProductId);
        var newItemsDict = updateDto.Items.ToDictionary(i => i.ProductId);

        foreach (var oldItem in order.OrderItems)
        {
            if (!newItemsDict.TryGetValue(oldItem.ProductId, out var newItem))
            {
                _context.OrderHistories.Add(new OrderHistory
                {
                    OrderId = id,
                    ChangedField = "Producto Eliminado",
                    OldValue = $"{oldItem.Product.Name} ({oldItem.Product.Code}) - Cantidad: {oldItem.Quantity}",
                    NewValue = string.Empty,
                    ChangedById = userId,
                    ChangedAt = now
                });
                _context.OrderItems.Remove(oldItem);
            }
            else
            {
                if (oldItem.Quantity != newItem.Quantity)
                {
                    _context.OrderHistories.Add(new OrderHistory
                    {
                        OrderId = id,
                        ChangedField = $"Cantidad de {oldItem.Product.Name} ({oldItem.Product.Code})",
                        OldValue = oldItem.Quantity.ToString("0.##"),
                        NewValue = newItem.Quantity.ToString("0.##"),
                        ChangedById = userId,
                        ChangedAt = now
                    });
                    oldItem.Quantity = newItem.Quantity;
                }
            }
        }

        foreach (var newItem in updateDto.Items)
        {
            if (!oldItemsDict.ContainsKey(newItem.ProductId))
            {
                var prod = products[newItem.ProductId];
                _context.OrderHistories.Add(new OrderHistory
                {
                    OrderId = id,
                    ChangedField = "Producto Agregado",
                    OldValue = string.Empty,
                    NewValue = $"{prod.Name} ({prod.Code}) - Cantidad: {newItem.Quantity}",
                    ChangedById = userId,
                    ChangedAt = now
                });

                _context.OrderItems.Add(new OrderItem
                {
                    OrderId = id,
                    ProductId = newItem.ProductId,
                    Quantity = newItem.Quantity
                });
            }
        }

        await _context.SaveChangesAsync();

        var updatedOrder = await _context.Orders
            .Include(o => o.Company)
            .Include(o => o.Creator)
            .Include(o => o.OrderItems)
            .ThenInclude(oi => oi.Product)
            .FirstAsync(o => o.Id == id);

        return MapToResponseDto(updatedOrder);
    }

    public async Task<List<OrderHistoryDto>> GetOrderHistoryAsync(int orderId, int userId, string role)
    {
        var order = await _context.Orders.FindAsync(orderId);
        if (order == null)
        {
            throw new KeyNotFoundException("Orden no encontrada.");
        }

        if (role == UserRole.Normal.ToString().ToLower())
        {
            var isAssociated = await _context.UserCompanies
                .AnyAsync(uc => uc.UserId == userId && uc.CompanyId == order.CompanyId);
            if (!isAssociated)
            {
                throw new UnauthorizedAccessException("No tiene acceso al historial de esta orden.");
            }
        }

        var history = await _context.OrderHistories
            .Include(oh => oh.Changer)
            .Where(oh => oh.OrderId == orderId)
            .OrderByDescending(oh => oh.ChangedAt)
            .ToListAsync();

        return history.Select(oh => new OrderHistoryDto
        {
            Id = oh.Id,
            OrderId = oh.OrderId,
            ChangedField = oh.ChangedField,
            OldValue = oh.OldValue,
            NewValue = oh.NewValue,
            ChangedById = oh.ChangedById,
            ChangedByUsername = oh.Changer.FullName,
            ChangedAt = oh.ChangedAt
        }).ToList();
    }

    private static OrderResponseDto MapToResponseDto(Order o)
    {
        return new OrderResponseDto
        {
            Id = o.Id,
            CompanyId = o.CompanyId,
            CompanyName = o.Company?.Name ?? string.Empty,
            CreatedById = o.CreatedById,
            CreatorName = o.Creator?.FullName ?? string.Empty,
            CreatedAt = o.CreatedAt,
            IsClosed = o.IsClosed,
            Items = o.OrderItems.Select(oi => new OrderItemResponseDto
            {
                Id = oi.Id,
                ProductId = oi.ProductId,
                ProductCode = oi.Product?.Code ?? string.Empty,
                ProductName = oi.Product?.Name ?? string.Empty,
                ProductType = oi.Product?.Type ?? string.Empty,
                ProductUnit = oi.Product?.Unit ?? string.Empty,
                Quantity = oi.Quantity
            }).ToList()
        };
    }
}
